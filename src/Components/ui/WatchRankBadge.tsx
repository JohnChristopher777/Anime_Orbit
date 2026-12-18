import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Lock, Palette, Trophy } from "lucide-react";
import JapaneseSprite from "./JapaneseSprite";
import {
  applyHelixAccent,
  getWatchRankProgress,
  loadSavedHelixAccent,
  WATCH_RANK_TIERS,
} from "../../utils/watchRank";
import { triggerSakugaCelebration } from "./SakugaCelebration";

interface WatchRankBadgeProps {
  watchHours: number;
  variant?: "card" | "compact";
  interactiveAccent?: boolean;
  className?: string;
}

/**
 * Borderless frosted liquid-glass Watch-Time Rank showcase.
 * Zero hard colored borders — sprites and typography carry clear distinction.
 */
export const WatchRankBadge: React.FC<WatchRankBadgeProps> = ({
  watchHours,
  variant = "card",
  interactiveAccent = true,
  className = "",
}) => {
  const rank = getWatchRankProgress(watchHours);
  const [selectedAccent, setSelectedAccent] = useState<string>(
    () => loadSavedHelixAccent() || rank.current.accent,
  );

  const handleSelectAccent = (
    color: string,
    label: string,
    sprite: typeof rank.current.sprite,
  ) => {
    if (!interactiveAccent) return;
    setSelectedAccent(color);
    applyHelixAccent(color, true);
    triggerSakugaCelebration(`${label} accent active`, {
      sprite,
      duration: 1700,
    });
  };

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={() =>
          triggerSakugaCelebration(
            `${rank.current.name} · ${rank.hours.toFixed(1)} hrs`,
            { sprite: rank.current.sprite, duration: 1700 },
          )
        }
        className={`frosted-liquid inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-montserrat font-bold cursor-pointer ${className}`}
        title={`${rank.current.name} — ${rank.hours.toFixed(1)} watch hours`}
      >
        <JapaneseSprite name={rank.current.sprite} size={18} />
        <span className="text-white truncate">{rank.current.name}</span>
        <span className="text-[11px] font-semibold text-neutral-400">
          {rank.hours.toFixed(0)}h
        </span>
      </button>
    );
  }

  return (
    <section
      className={`frosted-liquid rounded-3xl p-5 sm:p-6 space-y-5 ${className}`}
      aria-label="Watch-time rank and badges"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            onClick={() =>
              triggerSakugaCelebration(
                `${rank.current.name} · ${rank.hours.toFixed(1)} hrs (${rank.days} days)`,
                { sprite: rank.current.sprite },
              )
            }
            className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-2xl bg-white/[0.06] cursor-pointer"
            aria-label={`Celebrate ${rank.current.name} rank`}
          >
            <JapaneseSprite name={rank.current.sprite} size={40} animated />
          </motion.button>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.1] px-2.5 py-0.5 text-[11px] font-montserrat font-bold uppercase tracking-wider text-neutral-200">
                <Trophy size={11} />
                Tier {rank.unlocked.length}
              </span>
              <h3 className="font-montserrat text-2xl font-extrabold tracking-tight text-white">
                {rank.current.name}
              </h3>
            </div>
            <p className="text-sm text-neutral-300 leading-snug">
              {rank.current.tagline}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="font-montserrat text-3xl font-extrabold tracking-tight leading-none text-white">
            {rank.hours.toFixed(1)}
            <span className="ml-1 text-sm font-bold text-neutral-400">hrs</span>
          </div>
          <span className="mt-1 block text-xs font-medium text-neutral-400">
            {rank.days} full days watched
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-neutral-200">
            {rank.next
              ? `Next rank: ${rank.next.name} at ${rank.next.minHours} hrs`
              : "Top rank unlocked"}
          </span>
          <span className="text-neutral-300">
            {rank.next ? `${rank.hoursToNext} hrs to go` : "100%"}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${rank.progressPercent}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
            className="h-full rounded-full"
            style={{ background: "var(--helix-active-accent, #ffd700)" }}
          />
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-montserrat font-semibold text-neutral-400">
          <span className="inline-flex items-center gap-1.5">
            <Palette size={13} />
            {interactiveAccent
              ? "Unlocked ranks — click a badge to set your accent"
              : "Rank milestones"}
          </span>
          <span>
            {rank.unlocked.length} / {WATCH_RANK_TIERS.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {WATCH_RANK_TIERS.map((tier) => {
            const isUnlocked = rank.hours >= tier.minHours;
            const isSelectedAccent = interactiveAccent && selectedAccent === tier.accent;
            return (
              <button
                key={tier.id}
                type="button"
                disabled={!isUnlocked || !interactiveAccent}
                onClick={() => handleSelectAccent(tier.accent, tier.name, tier.sprite)}
                className={`relative flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center transition-all ${
                  isSelectedAccent
                    ? "bg-white/[0.14] cursor-pointer"
                    : isUnlocked
                      ? "bg-white/[0.05] hover:bg-white/[0.1] cursor-pointer"
                      : "bg-white/[0.02] opacity-40 cursor-not-allowed"
                }`}
              >
                {isSelectedAccent && (
                  <span
                    className="absolute top-1.5 right-1.5 grid h-4 w-4 place-items-center rounded-full text-black"
                    style={{ background: tier.accent }}
                    title="Active accent"
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
                {!isUnlocked && (
                  <span className="absolute top-2 right-2 text-neutral-500">
                    <Lock size={11} />
                  </span>
                )}
                <JapaneseSprite name={tier.sprite} size={30} />
                <span className="text-xs font-montserrat font-bold text-white leading-tight">
                  {tier.name}
                </span>
                <span className="text-[11px] font-medium text-neutral-400">
                  {tier.minHours === 0 ? "Starter" : `${tier.minHours}h+`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default WatchRankBadge;
