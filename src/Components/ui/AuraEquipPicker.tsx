import React from "react";
import { motion } from "framer-motion";
import { Check, Lock } from "lucide-react";
import {
  PROFILE_AURAS,
  type ProfileAura,
  type ProfileAuraId,
} from "../../utils/profileAura";
import JapaneseSprite from "./JapaneseSprite";

interface AuraEquipPickerProps {
  watchHours: number;
  equippedAura: ProfileAuraId;
  onEquip: (aura: ProfileAura) => void;
  saving?: boolean;
}

/**
 * AnimeHelix 8-Tier Aura Forge grid.
 * Syncs with ANIME_HELIX_RANKS, renders monochrome brush-stripe kamon icons
 * (opacity: 0.4 locked/inactive; --aura-primary + --aura-glow when active),
 * and showcases counter-rotating double-helix rings for Helix Overdrive (2,400h Apex).
 */
export const AuraEquipPicker: React.FC<AuraEquipPickerProps> = ({
  watchHours,
  equippedAura,
  onEquip,
  saving = false,
}) => {
  const unlockedCount = PROFILE_AURAS.filter((a) => watchHours >= a.minHours).length;

  const handleEquip = (aura: ProfileAura) => {
    if (saving || watchHours < aura.minHours) return;
    onEquip(aura);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.32, ease: "easeOut" }}
      className="scroll-panel p-5 sm:p-6 space-y-4 min-w-0 overflow-hidden"
      aria-label="Equip AnimeHelix aura"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-montserrat text-lg font-extrabold text-white leading-tight">
            Helix Auras
          </h3>
          <p className="text-xs sm:text-sm text-neutral-300 mt-0.5">
            Sets your avatar halo, scroll accent, and cursor spark trail.
          </p>
        </div>
        <span className="scroll-tag px-2.5 py-1 text-xs font-montserrat font-semibold tabular-nums">
          {unlockedCount} / {PROFILE_AURAS.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 min-w-0">
        {PROFILE_AURAS.map((aura) => {
          const unlocked = watchHours >= aura.minHours;
          const active = equippedAura === aura.id;

          return (
            <button
              key={aura.id}
              type="button"
              disabled={!unlocked || saving}
              data-active={active ? "true" : "false"}
              onClick={() => handleEquip(aura)}
              style={
                {
                  "--aura-primary": aura.primary,
                  "--aura-secondary": aura.secondary,
                  "--aura-glow": aura.glow,
                } as React.CSSProperties
              }
              className={`helix-rank-badge scroll-plaque relative flex flex-col items-center gap-2 p-3.5 text-center transition-colors min-w-0 ${
                active
                  ? "is-active cursor-pointer"
                  : unlocked
                    ? "hover:bg-white/[0.08] cursor-pointer"
                    : "opacity-40 cursor-not-allowed emakimono-locked-tile"
              }`}
            >
              {active && (
                <span
                  className="absolute top-2 right-2 grid h-4 w-4 place-items-center rounded-full text-black"
                  style={{ background: aura.primary }}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
              {!unlocked && (
                <span className="absolute top-2 right-2 text-neutral-400">
                  <Lock size={11} />
                </span>
              )}

              <div
                className={`helix-aura-avatar relative h-12 w-12 rounded-full is-${aura.id}`}
                style={
                  {
                    "--aura-primary": aura.primary,
                    "--aura-secondary": aura.secondary,
                    "--aura-glow": aura.glow,
                  } as React.CSSProperties
                }
              >
                <span className="helix-aura-ring" aria-hidden="true" />
                {aura.id === "helix-overdrive" && (
                  <span className="helix-aura-ring-counter" aria-hidden="true" />
                )}
                <div className="relative z-10 grid h-full w-full place-items-center rounded-full bg-[#121114]">
                  <JapaneseSprite name={aura.sprite} size={26} />
                </div>
              </div>

              <div className="min-w-0 space-y-0.5">
                <span className="block text-[11px] font-semibold tabular-nums" style={{ color: unlocked ? aura.primary : undefined }}>
                  {aura.kanji} · {aura.minHours === 0 ? "Starter" : `${aura.minHours}h+`}
                </span>
                <span className="block text-sm font-montserrat font-bold text-white truncate">
                  {aura.name}
                </span>
                <span className="block text-[11px] text-neutral-400 leading-snug">
                  {aura.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </motion.section>
  );
};

export default AuraEquipPicker;
