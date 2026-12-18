import React from "react";
import { motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";

interface HankoCounterProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange: (next: number) => void;
  onBlur?: () => void;
  ariaLabel?: string;
  showJump?: boolean;
  className?: string;
}

const clampValue = (v: number, min: number, max?: number) => {
  const lower = Math.max(min, Number.isFinite(v) ? v : min);
  return typeof max === "number" && max > 0 ? Math.min(max, lower) : lower;
};

/**
 * Signature mouse-interactive numeric stepper.
 * Supports click stepping, direct numeric input, mouse-wheel scrolling over the control,
 * and optional +5 jump button with spring micro-feedback.
 */
export const HankoCounter: React.FC<HankoCounterProps> = ({
  value,
  min = 0,
  max,
  step = 1,
  disabled = false,
  onChange,
  onBlur,
  ariaLabel = "Numeric value",
  className = "",
}) => {
  const roundToStep = (raw: number) => {
    const decimals = step < 1 ? 2 : 0;
    return Number(clampValue(raw, min, max).toFixed(decimals));
  };

  const apply = (nextRaw: number) => {
    if (disabled) return;
    const next = roundToStep(nextRaw);
    if (next !== value) onChange(next);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    apply(value + (e.deltaY < 0 ? step : -step));
  };

  const atMin = value <= min;
  const atMax = typeof max === "number" && max > 0 && value >= max;

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div
        onWheel={handleWheel}
        title="Scroll mouse wheel, click, or type exact number"
        className="helix-counter inline-flex items-center rounded-full transition-colors"
      >
        <motion.button
          type="button"
          whileTap={disabled || atMin ? undefined : { scale: 0.82 }}
          data-sakuga="pulse"
          disabled={disabled || atMin}
          onClick={() => apply(value - step)}
          aria-label={`Decrease ${ariaLabel}`}
        >
          <Minus size={13} />
        </motion.button>

        <input
          type="number"
          min={min}
          max={max && max > 0 ? max : undefined}
          step={step}
          disabled={disabled}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => apply(Number(e.target.value) || min)}
          onBlur={onBlur}
        />

        <motion.button
          type="button"
          whileTap={disabled || atMax ? undefined : { scale: 0.82 }}
          data-sakuga="impact"
          disabled={disabled || atMax}
          onClick={() => apply(value + step)}
          aria-label={`Increase ${ariaLabel}`}
        >
          <Plus size={13} />
        </motion.button>
      </div>
    </div>
  );
};

export default HankoCounter;
