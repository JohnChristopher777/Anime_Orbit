import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, X, ArrowRight } from "lucide-react";
import JapaneseSprite, { type JapaneseSpriteName } from "./JapaneseSprite";
import SpeedCounter from "./SpeedCounter";
import { acquireBodyScrollLock } from "../../utils/bodyScrollLock";

export interface StatPreviewItem {
  id: number | string;
  title: string;
  image?: string;
  route: string;
  meta?: string;
}

export interface InteractiveStatProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  sprite?: JapaneseSpriteName;
  subtitle?: string;
  sharePercent?: number;
  accent?: string;
  items?: StatPreviewItem[];
  className?: string;
  compact?: boolean;
}

/**
 * Clickable, hover-reactive stat card that enlarges smoothly into a full
 * breakdown modal displaying a Japanese sprite emblem, library share bar,
 * and clickable matching titles.
 */
export const InteractiveStatCard: React.FC<InteractiveStatProps> = ({
  label,
  value,
  icon,
  sprite = "flame",
  subtitle,
  sharePercent,
  accent,
  items = [],
  className = "",
}) => {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const release = acquireBodyScrollLock();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      release();
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const resolvedAccent = accent || "var(--helix-active-accent, #ffd700)";
  const pct =
    typeof sharePercent === "number" && Number.isFinite(sharePercent)
      ? Math.max(0, Math.min(100, Math.round(sharePercent)))
      : null;

  return (
    <>
      <motion.button
        type="button"
        data-sakuga="impact"
        onClick={() => setExpanded(true)}
        whileHover={{ y: -3, scale: 1.018 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: "spring", stiffness: 460, damping: 26 }}
        className={`game-stat-tile group relative flex flex-col justify-between items-start text-left w-full min-h-[122px] h-full rounded-2xl p-4 cursor-pointer transition-colors hover:z-10 ${className}`}
        aria-label={`Expand ${label}: ${value}`}
      >
        <span className="absolute top-3 right-3 opacity-0 group-hover:opacity-80 transition-opacity text-neutral-300">
          <Maximize2 size={12} />
        </span>

        <div className="flex items-center gap-2.5 w-full">
          {/* Progress ring wrapping a colored icon square */}
          <div className="relative h-10 w-10 flex-shrink-0 grid place-items-center">
            <svg viewBox="0 0 40 40" className="absolute inset-0 h-10 w-10 -rotate-90" aria-hidden="true">
              <circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.5" />
              {pct !== null && (
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke={resolvedAccent}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 17}
                  strokeDashoffset={2 * Math.PI * 17 * (1 - pct / 100)}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              )}
            </svg>
            <span
              className="grid h-7 w-7 place-items-center rounded-full transition-transform duration-150 group-hover:scale-110"
              style={{
                background: `color-mix(in srgb, ${resolvedAccent} 18%, transparent)`,
                color: resolvedAccent,
              }}
            >
              {icon}
            </span>
          </div>
          <span className="text-[11px] font-montserrat font-bold uppercase tracking-wider text-neutral-400 truncate">
            {label}
          </span>
        </div>

        <strong className="font-montserrat text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums mt-2 leading-none">
          <SpeedCounter value={value} />
        </strong>

        {pct !== null ? (
          <div className="w-full mt-3 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-montserrat font-semibold text-neutral-400">
              <span>{pct}%</span>
              <span className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: resolvedAccent }}>
                Inspect
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{ width: `${pct}%`, background: resolvedAccent }}
              />
            </div>
          </div>
        ) : (
          <span className="mt-3 text-[10px] font-montserrat font-semibold text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: resolvedAccent }}>
            Inspect details
          </span>
        )}
      </motion.button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onMouseDown={() => setExpanded(false)}
                className="fixed inset-0 z-[100020] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
                role="presentation"
              >
                <motion.section
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${label} detailed breakdown`}
                  initial={{ opacity: 0, scale: 0.84, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 14 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="stat-enlarge-modal frosted-liquid relative w-full max-w-lg rounded-3xl p-6 space-y-5 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Close expanded stat"
                    className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.16] transition-colors cursor-pointer"
                  >
                    <X size={17} />
                  </button>

                  <div className="flex items-center gap-4 pr-10">
                    <span
                      className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-2xl"
                      style={{
                        background: `radial-gradient(circle, color-mix(in srgb, ${resolvedAccent} 22%, transparent), rgba(255,255,255,0.04) 72%)`,
                      }}
                    >
                      <JapaneseSprite name={sprite} size={42} animated />
                    </span>
                    <div className="min-w-0">
                      <span
                        className="text-[11px] font-montserrat font-bold uppercase tracking-[0.14em]"
                        style={{ color: resolvedAccent }}
                      >
                        {label}
                      </span>
                      <div className="font-montserrat text-4xl font-extrabold text-white leading-tight mt-0.5">
                        {value}
                      </div>
                      {subtitle && (
                        <p className="text-xs text-neutral-400 mt-1">{subtitle}</p>
                      )}
                    </div>
                  </div>

                  {pct !== null && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-neutral-400">Share of library</span>
                        <span style={{ color: resolvedAccent }}>{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ type: "spring", stiffness: 140, damping: 22 }}
                          className="h-full rounded-full"
                          style={{ background: resolvedAccent }}
                        />
                      </div>
                    </div>
                  )}

                  {items.length > 0 ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-montserrat font-bold uppercase tracking-wider text-neutral-400">
                        <span>Matching titles</span>
                        <span>{items.length} shown</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                        {items.slice(0, 12).map((entry) => (
                          <Link
                            key={`${entry.route}-${entry.id}`}
                            to={entry.route}
                            onClick={() => setExpanded(false)}
                            className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] p-2 hover:bg-white/[0.12] transition-colors min-w-0"
                          >
                            {entry.image ? (
                              <img
                                src={entry.image}
                                alt=""
                                className="h-11 w-8 rounded-md object-cover flex-shrink-0 bg-neutral-900"
                              />
                            ) : (
                              <span className="h-11 w-8 rounded-md bg-white/[0.06] flex-shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <span className="block text-xs font-montserrat font-bold text-white truncate">
                                {entry.title}
                              </span>
                              {entry.meta && (
                                <span className="block text-[10px] text-neutral-400 truncate">
                                  {entry.meta}
                                </span>
                              )}
                            </div>
                            <ArrowRight size={12} className="text-neutral-500 flex-shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-xl bg-white/[0.05] p-3.5 text-xs text-neutral-400 text-center">
                      No individual titles are grouped here yet. Track more anime to populate this breakdown.
                    </p>
                  )}
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};

export default InteractiveStatCard;
