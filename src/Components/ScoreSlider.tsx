import React, { useEffect, useState } from "react";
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

const formatScore = (value: number) =>
  value > 0 ? value.toFixed(2).replace(/\.00$/, ".0") : "";

/**
 * Clean stars-only rating control with a seamlessly integrated inline typable _ / 10 value.
 */
const ScoreSlider: React.FC<ScoreSliderProps> = ({
  value,
  onChange,
  label = "Your score",
  id,
  disabled = false,
}) => {
  const score = clampScore(Number(value) || 0);
  const [draft, setDraft] = useState<string>(formatScore(score));
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) setDraft(formatScore(score));
  }, [score, isEditing]);

  const commit = (nextRaw: number) => onChange(clampScore(nextRaw));

  const commitDraft = () => {
    setIsEditing(false);
    const trimmed = draft.trim();
    if (!trimmed) {
      commit(0);
      setDraft("");
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(formatScore(score));
      return;
    }
    const next = clampScore(parsed);
    commit(next);
    setDraft(formatScore(next));
  };

  return (
    <div id={id} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-montserrat font-semibold text-neutral-300">
          {label}
        </span>

        <label
          className={`inline-flex items-center gap-1 font-montserrat text-sm font-extrabold tabular-nums transition-opacity ${
            disabled ? "opacity-50 cursor-not-allowed" : "cursor-text"
          }`}
          style={{ color: "var(--helix-active-accent, #ffd700)" }}
          title="Click to type any score from 0 to 10 (quarter-point steps)"
        >
          <Star
            size={13}
            fill={score > 0 || isEditing ? "currentColor" : "none"}
            className="flex-shrink-0"
            aria-hidden="true"
          />
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={10}
            step={0.25}
            disabled={disabled}
            value={draft}
            placeholder="—"
            aria-label={`${label} (0 to 10)`}
            onFocus={(e) => {
              setIsEditing(true);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              if (raw === "") return;
              const num = Number(raw);
              if (Number.isFinite(num) && num >= 0 && num <= 10) {
                commit(num);
              }
            }}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraft();
                e.currentTarget.blur();
              } else if (e.key === "Escape") {
                setIsEditing(false);
                setDraft(formatScore(score));
                e.currentTarget.blur();
              }
            }}
            className="w-[3.25rem] border-0 bg-transparent p-0 text-right font-montserrat text-sm font-extrabold tabular-nums outline-none placeholder:text-neutral-500 focus:underline decoration-2 underline-offset-4 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            style={{ color: "inherit" }}
          />
          <span className="opacity-85 select-none">/ 10</span>
        </label>
      </div>

      <StarRatingOrb
        value={score}
        disabled={disabled}
        onChange={(next) => {
          commit(next);
          if (!isEditing) setDraft(formatScore(next));
        }}
        label={`${label}: ${score} out of 10`}
      />
    </div>
  );
};

export default ScoreSlider;
