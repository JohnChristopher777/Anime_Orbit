import React, { useState } from "react";

interface InteractiveRadarChartProps {
  title: string;
  subtitle?: string;
  axes: Array<[string, number]>;
}

/**
 * Interactive 5-axis Genre Spider / Radar Chart.
 * Hover or click any vertex or label to highlight its spoke and read the exact title count & share.
 */
export const InteractiveRadarChart: React.FC<InteractiveRadarChartProps> = ({
  title,
  subtitle = "Hover any point to inspect your taste breakdown.",
  axes,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const safeAxes: Array<[string, number]> = Array.from({ length: 5 }, (_, i) => {
    const entry = axes[i];
    return entry ? [entry[0], Number(entry[1]) || 0] : [`Slot ${i + 1}`, 0];
  });

  const maxCount = Math.max(1, ...safeAxes.map(([, c]) => c));
  const totalCount = safeAxes.reduce((sum, [, c]) => sum + c, 0);

  const pointFor = (index: number, scale: number) => {
    const angle = -Math.PI / 2 + index * ((Math.PI * 2) / 5);
    return {
      x: 50 + Math.cos(angle) * 38 * scale,
      y: 50 + Math.sin(angle) * 38 * scale,
    };
  };

  const gridPolygon = (scale: number) =>
    safeAxes.map((_, i) => {
      const p = pointFor(i, scale);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");

  const dataPolygon = safeAxes
    .map(([, count], i) => {
      const p = pointFor(i, count / maxCount);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  const activeEntry = activeIndex !== null ? safeAxes[activeIndex] : null;
  const activeShare =
    activeEntry && totalCount > 0
      ? Math.round((activeEntry[1] / totalCount) * 100)
      : 0;

  return (
    <div className="frosted-liquid rounded-3xl p-4 sm:p-5 flex flex-col gap-3 min-w-0">
      <div>
        <h3 className="font-montserrat text-base font-extrabold text-white truncate">
          {title}
        </h3>
        <p className="text-xs text-neutral-400 mt-0.5">{subtitle}</p>
      </div>

      {/* Live readout strip so tooltip never obscures SVG labels */}
      <div className="min-h-[34px] flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs">
        {activeEntry ? (
          <>
            <span className="font-montserrat font-bold text-white truncate">
              {activeEntry[0]}
            </span>
            <span
              className="font-montserrat font-extrabold whitespace-nowrap"
              style={{ color: "var(--helix-active-accent, #ffd700)" }}
            >
              {activeEntry[1]} titles · {activeShare}%
            </span>
          </>
        ) : (
          <span className="text-neutral-500">
            Hover or tap a genre point below
          </span>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-[230px] aspect-square">
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label="Interactive genre taste radar chart"
          onPointerLeave={() => setActiveIndex(null)}
        >
          {[1, 0.75, 0.5, 0.25].map((scale) => (
            <polygon
              key={scale}
              points={gridPolygon(scale)}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="0.6"
            />
          ))}

          {safeAxes.map((_, i) => {
            const outer = pointFor(i, 1);
            const isHighlighted = activeIndex === i;
            return (
              <line
                key={`axis-${i}`}
                x1="50"
                y1="50"
                x2={outer.x}
                y2={outer.y}
                stroke={
                  isHighlighted
                    ? "var(--helix-active-accent, #ffd700)"
                    : "rgba(255,255,255,0.14)"
                }
                strokeWidth={isHighlighted ? "1.1" : "0.6"}
                style={{ transition: "stroke 160ms ease, stroke-width 160ms ease" }}
              />
            );
          })}

          <polygon
            points={dataPolygon}
            fill="color-mix(in srgb, var(--helix-active-accent, #ffd700) 24%, transparent)"
            stroke="var(--helix-active-accent, #ffd700)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {safeAxes.map(([genre, count], i) => {
            const p = pointFor(i, count / maxCount);
            const isHighlighted = activeIndex === i;
            return (
              <g
                key={`${genre}-${i}`}
                onPointerEnter={() => setActiveIndex(i)}
                onClick={() => setActiveIndex(activeIndex === i ? null : i)}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r="7" fill="transparent" />
                {isHighlighted && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="5.2"
                    fill="color-mix(in srgb, var(--helix-active-accent, #ffd700) 28%, transparent)"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHighlighted ? "3" : "2.1"}
                  fill="var(--helix-active-accent, #ffd700)"
                  stroke="#09090d"
                  strokeWidth="0.9"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive clickable genre legend chips below chart */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {safeAxes.map(([genre, count], i) => {
          const isHighlighted = activeIndex === i;
          return (
            <button
              key={`chip-${genre}-${i}`}
              type="button"
              onPointerEnter={() => setActiveIndex(i)}
              onPointerLeave={() => setActiveIndex(null)}
              onClick={() => setActiveIndex(isHighlighted ? null : i)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-montserrat font-semibold transition-colors cursor-pointer ${
                isHighlighted
                  ? "bg-white/[0.16] text-white"
                  : "bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white"
              }`}
            >
              <span className="truncate max-w-[92px]">{genre}</span>
              <span
                className="font-bold"
                style={{ color: "var(--helix-active-accent, #ffd700)" }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveRadarChart;
