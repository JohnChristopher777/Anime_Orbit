import React, { useEffect, useState } from "react";

interface SpeedCounterProps {
  value: number | string;
  durationMs?: number;
  className?: string;
}

/**
 * Aceternity-inspired Speed Counter for stat numbers.
 * Preserves non-numeric suffixes (e.g. "1337.6h") and respects prefers-reduced-motion.
 */
export const SpeedCounter: React.FC<SpeedCounterProps> = ({
  value,
  durationMs = 520,
  className = "",
}) => {
  const raw = String(value);
  const match = raw.match(/^(-?[\d.,]+)(.*)$/);
  const target = match ? Number(match[1].replace(/,/g, "")) : NaN;
  const suffix = match ? match[2] : "";
  const decimals = match && match[1].includes(".") ? match[1].split(".")[1].length : 0;

  const [display, setDisplay] = useState<string>(raw);

  useEffect(() => {
    if (!Number.isFinite(target)) {
      setDisplay(raw);
      return;
    }
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(raw);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;
      const formatted = decimals > 0 ? current.toFixed(decimals) : String(Math.round(current));
      setDisplay(`${formatted}${suffix}`);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(raw);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [raw, target, suffix, decimals, durationMs]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
};

export default SpeedCounter;
