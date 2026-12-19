import React, { useMemo, useState } from "react";
import { Flame, Calendar } from "lucide-react";

interface ActivityHeatmapProps {
  watchlist: any[];
  mangaList?: any[];
  completedCount?: number;
  totalTracked?: number;
  className?: string;
}

const DAY_MS = 86_400_000;
const WEEKS = 24;

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseEntryDate(raw: unknown): string | null {
  if (!raw) return null;
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return null;
  return toDateKey(d);
}

/**
 * LeetCode-style Activity Heatmap paired with a compact Watchlist Completion Ring
 * so the box fills its height evenly with zero dead vertical space.
 */
export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  watchlist,
  mangaList = [],
  completedCount = 0,
  totalTracked,
  className = "",
}) => {
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null);

  const { columns, totalActiveDays, currentStreak, maxStreak, totalEvents } = useMemo(() => {
    const counts = new Map<string, number>();
    const bump = (raw: unknown) => {
      const key = parseEntryDate(raw);
      if (!key) return;
      counts.set(key, (counts.get(key) || 0) + 1);
    };

    const all = [
      ...(Array.isArray(watchlist) ? watchlist : []),
      ...(Array.isArray(mangaList) ? mangaList : []),
    ];
    all.forEach((item) => {
      bump(item?.updatedAt);
      bump(item?.startedAt || item?.startDate);
      bump(item?.finishedAt || item?.endDate);
      if (Array.isArray(item?.progressNotes)) {
        item.progressNotes.forEach((note: any) => {
          bump(note?.date || note?.createdAt || note?.updatedAt);
        });
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totalDays = WEEKS * 7;
    const start = new Date(today.getTime() - (totalDays - 1) * DAY_MS);

    const gridCols: Array<Array<{ date: string; count: number; level: number }>> = [];
    let activeDays = 0;
    let events = 0;
    let running = 0;
    let best = 0;

    for (let w = 0; w < WEEKS; w += 1) {
      const col: Array<{ date: string; count: number; level: number }> = [];
      for (let d = 0; d < 7; d += 1) {
        const current = new Date(start.getTime() + (w * 7 + d) * DAY_MS);
        const key = toDateKey(current);
        const count = counts.get(key) || 0;
        if (count > 0) {
          activeDays += 1;
          events += count;
          running += 1;
          if (running > best) best = running;
        } else {
          running = 0;
        }
        const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
        col.push({ date: key, count, level });
      }
      gridCols.push(col);
    }

    let streak = 0;
    for (let offset = 0; offset < totalDays; offset += 1) {
      const key = toDateKey(new Date(today.getTime() - offset * DAY_MS));
      if ((counts.get(key) || 0) > 0) {
        streak += 1;
      } else if (offset > 0) {
        break;
      }
    }

    return {
      columns: gridCols,
      totalActiveDays: activeDays,
      currentStreak: streak,
      maxStreak: best,
      totalEvents: events,
    };
  }, [watchlist, mangaList]);

  const total = typeof totalTracked === "number" ? totalTracked : watchlist.length;
  const pct = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);

  return (
    <section
      className={`scroll-panel helix-activity-panel p-5 flex flex-col justify-between gap-4 min-w-0 overflow-hidden ${className}`}
      aria-label="Viewing activity heatmap and watchlist completion"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-22 w-22 flex-shrink-0 grid place-items-center" style={{ width: 88, height: 88 }}>
            <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="44" cy="44" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="7" />
              <circle
                cx="44"
                cy="44"
                r={r}
                fill="none"
                stroke="#ffd700"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="font-montserrat text-lg font-extrabold text-white tabular-nums">{pct}%</span>
              <span className="text-[10px] text-neutral-400 tabular-nums mt-0.5">{completedCount}/{total}</span>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            <h3 className="font-montserrat text-sm font-extrabold text-white">
              Watchlist activity
            </h3>
            <p className="text-neutral-300 tabular-nums">
              {totalEvents} updates · last {WEEKS} weeks
            </p>
            <div className="flex flex-wrap items-center gap-3 text-neutral-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Flame size={12} className="text-[#ffd700]" />
                {currentStreak}d streak (best {maxStreak}d)
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} />
                {totalActiveDays}d active
              </span>
            </div>
          </div>
        </div>
        <div className="text-xs text-neutral-400 tabular-nums">
          {hovered
            ? `${hovered.date}: ${hovered.count} update${hovered.count === 1 ? "" : "s"}`
            : "Hover a square to inspect"}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="helix-heatmap-grid"
          role="img"
          aria-label={`Activity grid showing ${totalActiveDays} active days over ${WEEKS} weeks`}
        >
          {columns.map((col, ci) => (
            <div key={ci} className="helix-heatmap-col">
              {col.map((cell) => (
                <span
                  key={cell.date}
                  data-level={cell.level}
                  className="helix-heatmap-cell"
                  title={`${cell.date} — ${cell.count} update${cell.count === 1 ? "" : "s"}`}
                  onMouseEnter={() => setHovered({ date: cell.date, count: cell.count })}
                  onMouseLeave={() => setHovered(null)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 text-[11px] text-neutral-400">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((lvl) => (
          <span key={lvl} className="helix-heatmap-cell" data-level={lvl} aria-hidden="true" />
        ))}
        <span>More</span>
      </div>
    </section>
  );
};

export default ActivityHeatmap;
