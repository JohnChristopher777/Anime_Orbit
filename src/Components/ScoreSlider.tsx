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

/**
 * Strictly permits 0..10 with up to 2 decimal places and no leading zeroes
 * like "01.25" or values like "10.5", "-1", or "9.123".
 */
const SCORE_INPUT_REGEX = /^(?:10(?:\.0{0,2})?|0(?:\.[0-9]{0,2})?|[1-9](?:\.[0-9]{0,2})?)?$/;

const clampScore = (value: number) =>
  Math.min(10, Math.max(0, Math.round(value * 4) / 4));

const formatScore = (value: number) =>
  value > 0 ? value.toFixed(2).replace(/\.00$/, ".0") : "";

/**
 * Stars-only rating control paired with a compact inline typable 0–10 readout.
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
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-montserrat font-semibold text-neutral-300">
          {label}
        </span>

        <div
          className={`score-inline-readout ${disabled ? "is-disabled" : ""}`}
          style={{ color: "var(--helix-active-accent, #ffd700)" }}
          title="Type a score from 0 to 10 (max 2 decimals, e.g. 8.5 or 9.25)"
        >
          <Star
            size={13}
            fill={score > 0 || isEditing ? "currentColor" : "none"}
            className="flex-shrink-0"
            aria-hidden="true"
          />
          <input
            type="text"
            inputMode="decimal"
            maxLength={5}
            disabled={disabled}
            value={draft}
            placeholder="0.0"
            aria-label={`${label} (0 to 10)`}
            autoComplete="off"
            spellCheck={false}
            onFocus={(e) => {
              setIsEditing(true);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const raw = e.target.value.replace(/,/g, ".").trim();
              if (!SCORE_INPUT_REGEX.test(raw)) return;
              setDraft(raw);
              if (raw === "" || raw.endsWith(".")) return;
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
            style={{ color: "inherit" }}
          />
          <span className="score-inline-readout__max" aria-hidden="true">
            / 10
          </span>
        </div>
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
