import React from "react";
import { Check, Flame, Lock } from "lucide-react";
import {
  PROFILE_AURAS,
  type ProfileAura,
  type ProfileAuraId,
} from "../../utils/profileAura";
import JapaneseSprite from "./JapaneseSprite";
import { triggerSakugaCelebration } from "./SakugaCelebration";

interface AuraEquipPickerProps {
  watchHours: number;
  equippedAura: ProfileAuraId;
  onEquip: (aura: ProfileAura) => void;
  saving?: boolean;
}

/**
 * Borderless frosted liquid-glass Fire Aura equip grid.
 * The spinning aura ring itself provides all distinction (zero hard borders).
 */
export const AuraEquipPicker: React.FC<AuraEquipPickerProps> = ({
  watchHours,
  equippedAura,
  onEquip,
  saving = false,
}) => {
  const handleEquip = (aura: ProfileAura) => {
    if (saving || watchHours < aura.minHours) return;
    onEquip(aura);
    triggerSakugaCelebration(`${aura.name} aura equipped`, {
      sprite: aura.sprite,
      duration: 1800,
    });
  };

  return (
    <section
      className="frosted-liquid rounded-3xl p-5 sm:p-6 space-y-4"
      aria-label="Equip interactive fire aura"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/[0.08] text-white">
            <Flame size={19} />
          </span>
          <div>
            <h3 className="font-montserrat text-lg font-extrabold text-white leading-tight">
              Profile Aura
            </h3>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Wraps your profile avatar and top navbar button.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-montserrat font-semibold text-neutral-300">
          {PROFILE_AURAS.filter((a) => watchHours >= a.minHours).length} / {PROFILE_AURAS.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PROFILE_AURAS.map((aura) => {
          const unlocked = watchHours >= aura.minHours;
          const active = equippedAura === aura.id;

          return (
            <button
              key={aura.id}
              type="button"
              disabled={!unlocked || saving}
              data-sakuga={active ? "slash" : "impact"}
              onClick={() => handleEquip(aura)}
              className={`relative flex flex-col items-center gap-2.5 rounded-2xl p-4 text-center transition-all ${
                active
                  ? "bg-white/[0.13] cursor-pointer"
                  : unlocked
                    ? "bg-white/[0.04] hover:bg-white/[0.09] cursor-pointer"
                    : "bg-white/[0.015] opacity-40 cursor-not-allowed"
              }`}
            >
              {active && (
                <span className="absolute top-2.5 right-2.5 grid h-5 w-5 place-items-center rounded-full bg-white text-black">
                  <Check size={11} strokeWidth={3} />
                </span>
              )}
              {!unlocked && (
                <span className="absolute top-2.5 right-2.5 text-neutral-500">
                  <Lock size={12} />
                </span>
              )}

              <div
                className={`helix-aura-avatar relative h-12 w-12 rounded-full ${aura.id !== "none" ? `is-${aura.id}` : "is-none"}`}
                style={
                  {
                    "--aura-primary": aura.primary,
                    "--aura-secondary": aura.secondary,
                    "--aura-glow": aura.glow,
                  } as React.CSSProperties
                }
              >
                {aura.id !== "none" && (
                  <>
                    <span className="helix-aura-ring" aria-hidden="true" />
                    <span className="helix-aura-flames" aria-hidden="true" />
                  </>
                )}
                <div className="relative z-10 grid h-full w-full place-items-center rounded-full bg-[#111118]">
                  <JapaneseSprite name={aura.sprite} size={24} />
                </div>
              </div>

              <div className="min-w-0 space-y-0.5">
                <span className="block text-sm font-montserrat font-bold text-white truncate">
                  {aura.name}
                </span>
                <span className="block text-xs text-neutral-400">
                  {unlocked ? aura.description : `At ${aura.minHours} hrs`}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default AuraEquipPicker;
