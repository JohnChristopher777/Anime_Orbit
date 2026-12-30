import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { triggerSakugaBurst } from "./SakugaCanvas";
import { triggerSakugaCelebration } from "./SakugaCelebration";

interface StarRatingOrbProps {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  starCount?: number;
  label?: string;
}

const getMood = (score: number): { text: string; color: string } => {
  if (score <= 0) return { text: "Not rated", color: "#94a3b8" };
  if (score >= 9.5) return { text: "Masterpiece", color: "#ffd700" };
  if (score >= 8.5) return { text: "Outstanding", color: "#fb923c" };
  if (score >= 7.5) return { text: "Great", color: "#34d399" };
  if (score >= 6.5) return { text: "Good", color: "#38bdf8" };
  if (score >= 5.5) return { text: "Enjoyable", color: "#60a5fa" };
  if (score >= 4.5) return { text: "Mixed", color: "#facc15" };
  if (score >= 3.5) return { text: "Flawed", color: "#fb923c" };
  if (score >= 2.5) return { text: "Poor", color: "#f87171" };
  if (score >= 1.5) return { text: "Terrible", color: "#ef4444" };
  return { text: "Unwatchable", color: "#dc2626" };
};

const snapQuarter = (val: number) =>
  Math.min(10, Math.max(0, Math.round(val * 4) / 4));

/**
 * Mouse-interactive 10-star scrubber with live hover preview, pointer drag support,
 * quarter-point precision, and clear English score labels.
 */
export const StarRatingOrb: React.FC<StarRatingOrbProps> = ({
  value,
  onChange,
  disabled = false,
  starCount = 10,
  label = "Rate with stars",
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [hoverScore, setHoverScore] = useState<number | null>(null);

  const displayed = hoverScore !== null ? hoverScore : value;
  const mood = getMood(displayed);

  const computeScoreFromPointer = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return value;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return snapQuarter(ratio * starCount);
  };

  const commit = (nextRaw: number, clientX?: number, clientY?: number) => {
    const next = snapQuarter(nextRaw);
    onChange(next);
    if (next === 10) {
      if (clientX !== undefined && clientY !== undefined) {
        triggerSakugaBurst(clientX, clientY, "slash", "#ffd700");
      }
      triggerSakugaCelebration("10 / 10 Masterpiece!", {
        sprite: "hanabi",
        accent: "#ffd700",
        badge: "10/10",
        duration: 2100,
      });
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={starCount}
        aria-valuenow={value}
        onPointerDown={(e) => {
          if (disabled) return;
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const s = computeScoreFromPointer(e.clientX);
          setHoverScore(s);
          commit(s, e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (disabled) return;
          const s = computeScoreFromPointer(e.clientX);
          setHoverScore(s);
          if (draggingRef.current) onChange(s);
        }}
        onPointerUp={(e) => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          const s = computeScoreFromPointer(e.clientX);
          commit(s, e.clientX, e.clientY);
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
          setHoverScore(null);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            commit(value + 0.25);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            commit(value - 0.25);
          }
        }}
        className={`relative inline-flex items-center gap-0.5 sm:gap-1 rounded-xl bg-white/[0.06] px-2.5 py-2 select-none touch-none ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-white/[0.1]"
        }`}
      >
        {Array.from({ length: starCount }).map((_, idx) => {
          const fill = Math.max(0, Math.min(1, displayed - idx));
          return (
            <motion.span
              key={idx}
              animate={{ scale: fill > 0.5 && hoverScore !== null ? 1.15 : 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
              className="relative inline-flex h-5 w-5 items-center justify-center"
              aria-hidden="true"
            >
              <Star size={17} className="text-neutral-700" strokeWidth={1.8} />
              {fill > 0 && (
                <span
                  className="absolute inset-0 flex items-center justify-center overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Star
                    size={17}
                    fill={mood.color}
                    color={mood.color}
                    strokeWidth={1.8}
                    className="flex-shrink-0"
                  />
                </span>
              )}
            </motion.span>
          );
        })}
      </div>

      <span
        className="inline-flex items-center rounded-full px-3 py-1 text-xs font-montserrat font-bold"
        style={{
          background: `${mood.color}22`,
          color: mood.color,
        }}
      >
        {mood.text}
      </span>
    </div>
  );
};

export default StarRatingOrb;
