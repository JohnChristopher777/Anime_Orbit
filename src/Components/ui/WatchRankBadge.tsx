import React, { useState } from "react";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import JapaneseSprite from "./JapaneseSprite";
import {
  applyHelixAccent,
  getWatchRankProgress,
  loadSavedHelixAccent,
  WATCH_RANK_TIERS,
} from "../../utils/watchRank";

interface WatchRankBadgeProps {
  watchHours: number;
  variant?: "card" | "compact";
  interactiveAccent?: boolean;
  className?: string;
}

/**
 * AnimeHelix Rank Scroll with colourful JapaneseSprite emblems and
 * a sleek horizontal progress-filament variant for the Sidebar.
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

  const handleSelectAccent = (color: string) => {
    if (!interactiveAccent) return;
    setSelectedAccent(color);
    applyHelixAccent(color, true);
  };

  // Redesigned clean Sidebar compact rank filament
  if (variant === "compact") {
    return (
      <div
        className={`w-full rounded-xl bg-white/[0.04] px-3 py-2 space-y-1.5 ${className}`}
        title={`${rank.current.name} — ${rank.hours.toFixed(1)} hrs (~${rank.approxEpisodes.toLocaleString()} eps)`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-montserrat font-bold text-white min-w-0">
            <JapaneseSprite name={rank.current.sprite} size={18} animated />
            <span className="truncate">{rank.current.name}</span>
          </span>
          <span className="text-[11px] font-semibold tabular-nums" style={{ color: rank.current.accent }}>
            {rank.hours.toFixed(0)}h
          </span>
        </div>
        <div className="h-[3px] w-full rounded-full bg-white/[0.1] overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${rank.progressPercent}%`, background: rank.current.accent }}
          />
        </div>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.32, ease: "easeOut" }}
      className={`scroll-panel p-5 sm:p-6 space-y-5 min-w-0 overflow-hidden ${className}`}
      aria-label="AnimeHelix watch-time ranks"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="scroll-plaque grid h-14 w-14 flex-shrink-0 place-items-center"
            style={{ borderColor: rank.current.accent, boxShadow: `0 0 18px ${rank.current.glow}` }}
          >
            <JapaneseSprite name={rank.current.sprite} size={36} animated />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="hanko-seal inline-flex items-center px-2 py-0.5 text-[11px] font-montserrat font-bold">
                {rank.current.kanji}
              </span>
              <h3 className="font-montserrat text-xl font-extrabold tracking-tight text-white">
                {rank.current.name}
              </h3>
            </div>
            <p className="text-xs text-neutral-300 leading-snug">{rank.current.tagline}</p>
          </div>
        </div>

        <div className="text-left sm:text-right tabular-nums">
          <div className="font-montserrat text-2xl font-extrabold leading-none text-white">
            {rank.hours.toFixed(0)}
            <span className="ml-1 text-xs font-bold text-neutral-400">hrs</span>
          </div>
          <span className="mt-1 block text-[11px] font-medium text-neutral-400">
            ~{rank.approxEpisodes.toLocaleString()} eps
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
          <span className="text-neutral-200">
            {rank.next ? `${rank.hours.toFixed(0)}h / ${rank.next.minHours}h to ${rank.next.name}` : "Apex tier reached"}
          </span>
          <span className="text-neutral-400">{rank.next ? `${rank.hoursToNext}h left` : "8 / 8"}</span>
        </div>
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.12]">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${rank.progressPercent}%`, background: rank.current.accent }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 min-w-0">
        {WATCH_RANK_TIERS.map((tier) => {
          const isUnlocked = rank.hours >= tier.minHours;
          const isSelectedAccent = interactiveAccent && selectedAccent === tier.accent;
          return (
            <motion.button
              key={tier.id}
              type="button"
              disabled={!isUnlocked || !interactiveAccent}
              whileHover={isUnlocked ? { y: -2, scale: 1.03 } : undefined}
              whileTap={isUnlocked ? { scale: 0.96 } : undefined}
              onClick={() => handleSelectAccent(tier.accent)}
              className={`scroll-plaque relative overflow-hidden flex flex-col items-center gap-1.5 p-3 text-center transition-colors min-w-0 ${
                isSelectedAccent
                  ? "is-active cursor-pointer"
                  : isUnlocked
                    ? "hover:bg-white/[0.08] cursor-pointer"
                    : "opacity-45 cursor-not-allowed emakimono-locked-tile"
              }`}
            >
              {!isUnlocked && (
                <>
                  <svg className="emakimono-chain-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <line x1="-6" y1="22" x2="106" y2="78" stroke="currentColor" strokeWidth="2.5" strokeDasharray="7 4" opacity="0.45" />
                    <line x1="106" y1="22" x2="-6" y2="78" stroke="currentColor" strokeWidth="2.5" strokeDasharray="7 4" opacity="0.35" />
                  </svg>
                  <span className="absolute top-1.5 right-1.5 z-10 text-neutral-400"><Lock size={11} /></span>
                </>
              )}
              <JapaneseSprite name={tier.sprite} size={28} />
              <span className="text-xs font-montserrat font-bold leading-tight truncate max-w-full text-white">
                {tier.name}
              </span>
              <span className="text-[11px] opacity-75 tabular-nums">
                {tier.minHours === 0 ? "Starter" : `${tier.minHours}h`}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
};

export default WatchRankBadge;
