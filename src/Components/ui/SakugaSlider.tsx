import React, { useRef, useState } from "react";
import { triggerSakugaCelebration } from "./SakugaCelebration";

interface SmokePuff {
  id: number;
  leftPct: number;
  dx: number;
  dy: number;
  size: number;
}

interface SakugaSliderProps {
  value: number;
  min?: number;
  max: number;
  step?: number;
  disabled?: boolean;
  unitLabel?: string;
  onChange: (next: number) => void;
  onCommit?: (finalVal: number) => void;
  ariaLabel?: string;
  celebrateComplete?: boolean;
}

let puffSeq = 0;

/**
 * Inspired directly by finktheartist/sakuga-vfx `<sakuga-slider>`.
 * Track, fill, and thumb share one exact `top: 50%` centerline (zero misalignment).
 * Dragging fast stretches the thumb into an anime teardrop and trails cumulus smoke puffs.
 */
export const SakugaSlider: React.FC<SakugaSliderProps> = ({
  value,
  min = 0,
  max,
  step = 1,
  disabled = false,
  unitLabel = "",
  onChange,
  onCommit,
  ariaLabel = "Progress slider",
  celebrateComplete = true,
}) => {
  const [dragging, setDragging] = useState(false);
  const [stretch, setStretch] = useState(0); // negative = left stretch, positive = right stretch
  const [puffs, setPuffs] = useState<SmokePuff[]>([]);
  const lastValRef = useRef(value);
  const lastPuffRef = useRef(0);
  const settleTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; active: boolean } | null>(null);

  const safeMax = Math.max(min + step, max || 1);
  const clamped = Math.min(safeMax, Math.max(min, value));
  const percent = ((clamped - min) / (safeMax - min)) * 100;

  const spawnSmoke = (nextPct: number, delta: number) => {
    const now = performance.now();
    if (now - lastPuffRef.current < 55) return;
    lastPuffRef.current = now;
    const id = ++puffSeq;
    const dir = delta >= 0 ? -1 : 1;
    const puff: SmokePuff = {
      id,
      leftPct: nextPct,
      dx: dir * (10 + Math.random() * 14),
      dy: -(8 + Math.random() * 12),
      size: 12 + Math.random() * 10,
    };
    setPuffs((prev) => [...prev.slice(-8), puff]);
    window.setTimeout(() => {
      setPuffs((prev) => prev.filter((item) => item.id !== id));
    }, 540);
  };

  const handleRangeChange = (next: number) => {
    const delta = next - lastValRef.current;
    lastValRef.current = next;
    onChange(next);
    const nextPct = ((Math.min(safeMax, Math.max(min, next)) - min) / (safeMax - min)) * 100;
    const intensity = Math.max(-1, Math.min(1, delta / Math.max(1, safeMax * 0.06)));
    setStretch(intensity);
    if (Math.abs(delta) > 0) spawnSmoke(nextPct, delta);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => setStretch(0), 110);
  };

  const commitValue = (next: number) => {
    const val = Math.min(safeMax, Math.max(min, next));
    onCommit?.(val);
    if (celebrateComplete && val >= safeMax && value < safeMax) {
      triggerSakugaCelebration(
        unitLabel ? `All ${safeMax} ${unitLabel} completed` : "Completed",
        { sprite: "flame", duration: 2000 },
      );
    }
  };

  const scaleX = 1 + Math.abs(stretch) * 0.55;
  const scaleY = 1 - Math.abs(stretch) * 0.24;
  const origin = stretch >= 0 ? "75% 50%" : "25% 50%";

  return (
    <div className="relative pt-2 pb-1 select-none">
      {/* Live floating readout only during drag (no duplicate count at rest) */}
      {dragging && (
        <div
          className="frosted-liquid pointer-events-none absolute -top-6 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-montserrat font-bold text-white whitespace-nowrap"
          style={{
            left: `clamp(2.2rem, ${percent}%, calc(100% - 2.2rem))`,
          }}
        >
          {clamped} / {safeMax}
        </div>
      )}

      {/* Single exact horizontal axis rail */}
      <div className="relative h-7 w-full">
        {/* Background track centered at exactly 50% */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full bg-white/[0.14]"
        />

        {/* Active fill centered at exactly 50% */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-[6px] rounded-full"
          style={{
            width: `${percent}%`,
            background: "var(--helix-active-accent, #ffd700)",
          }}
        />

        {/* Rolling sakuga-vfx cumulus smoke clouds */}
        {puffs.map((p) => (
          <span
            key={p.id}
            aria-hidden="true"
            className="sakuga-smoke-puff"
            style={
              {
                left: `${p.leftPct}%`,
                top: "50%",
                width: `${p.size}px`,
                height: `${p.size}px`,
                "--puff-dx": `${p.dx}px`,
                "--puff-dy": `${p.dy}px`,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Accessible native input overlay (zero visible chrome) */}
        <input
          type="range"
          min={min}
          max={safeMax}
          step={step}
          value={clamped}
          disabled={disabled}
          aria-label={ariaLabel}
          onPointerDown={(e) => {
            if (e.pointerType === "touch") {
              touchStartRef.current = { x: e.clientX, y: e.clientY, active: false };
              return;
            }
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "touch" && touchStartRef.current) {
              const dx = Math.abs(e.clientX - touchStartRef.current.x);
              const dy = Math.abs(e.clientY - touchStartRef.current.y);
              if (!touchStartRef.current.active && dx > 6 && dx > dy) {
                touchStartRef.current.active = true;
                setDragging(true);
              }
            }
          }}
          onPointerUp={() => {
            touchStartRef.current = null;
            setDragging(false);
            setStretch(0);
            commitValue(clamped);
          }}
          onKeyUp={() => commitValue(clamped)}
          onBlur={() => commitValue(clamped)}
          onChange={(e) => {
            if (touchStartRef.current && !touchStartRef.current.active) return;
            handleRangeChange(Number(e.target.value));
          }}
          style={{ touchAction: "pan-y" }}
          className="helix-range-overlay"
        />

        {/* Teardrop-stretching Sakuga thumb dead-centered at top: 50% */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 h-[18px] w-[18px] rounded-full shadow-md"
          style={{
            left: `${percent}%`,
            background: "#ffffff",
            transformOrigin: origin,
            transform: `translate(-50%, -50%) scale(${scaleX.toFixed(2)}, ${scaleY.toFixed(2)})`,
            transition: dragging ? "transform 70ms ease-out" : "transform 220ms cubic-bezier(0.22, 1.4, 0.36, 1)",
            boxShadow: dragging
              ? "0 0 0 4px color-mix(in srgb, var(--helix-active-accent, #ffd700) 28%, transparent), 0 4px 12px rgba(0,0,0,0.45)"
              : "0 2px 8px rgba(0,0,0,0.45)",
          }}
        />
      </div>
    </div>
  );
};

export default SakugaSlider;
