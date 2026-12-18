import React from "react";
import { Star } from "lucide-react";
import StarRatingOrb from "./ui/StarRatingOrb";

interface ScoreSliderProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  id?: string;
  disabled?: boolean;
}

const clampScore = (value: number) =>
  Math.min(10, Math.max(0, Math.round(value * 4) / 4));

/**
 * Clean stars-only rating control (interactive 10-star scrubber with live hover preview).
 */
const ScoreSlider: React.FC<ScoreSliderProps> = ({
  value,
  onChange,
  label = "Your score",
  id,
  disabled = false,
}) => {
  const score = clampScore(Number(value) || 0);
  const commit = (nextRaw: number) => onChange(clampScore(nextRaw));

  return (
    <div id={id} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-montserrat font-bold uppercase tracking-wider text-neutral-300">
          {label}
        </span>
        <output
          aria-live="polite"
          className="inline-flex items-center gap-1 font-montserrat text-sm font-extrabold tabular-nums"
          style={{ color: "var(--helix-active-accent, #ffd700)" }}
        >
          {score > 0 ? (
            <>
              <Star size={13} fill="currentColor" />
              {score.toFixed(2).replace(/\.00$/, ".0")} / 10
            </>
          ) : (
            "Not rated"
          )}
        </output>
      </div>

      <StarRatingOrb
        value={score}
        disabled={disabled}
        onChange={commit}
        label={`${label}: ${score} out of 10`}
      />
    </div>
  );
};

export default ScoreSlider;
