import React, { useState } from "react";
import { getAuraById, type ProfileAuraId } from "../../utils/profileAura";
import { triggerSakugaFromElement } from "./SakugaCanvas";

interface AuraAvatarProps {
  auraId?: ProfileAuraId | string | null;
  children: React.ReactNode;
  className?: string;
  sizeClass?: string;
  interactive?: boolean;
}

/**
 * Wraps any circular profile avatar with an interactive Japanese fire/spirit aura.
 * Hover or click flares up the ring and emits a matching Sakuga spark burst.
 */
export const AuraAvatar: React.FC<AuraAvatarProps> = ({
  auraId,
  children,
  className = "",
  sizeClass = "w-24 h-24 sm:w-28 sm:h-28",
  interactive = true,
}) => {
  const aura = getAuraById(auraId);
  const [flared, setFlared] = useState(false);
  const hasFire = aura.id !== "sumi";

  const ignite = (el: HTMLElement) => {
    if (!interactive || !hasFire) return;
    setFlared(true);
    triggerSakugaFromElement(el, "slash", aura.primary);
    window.setTimeout(() => setFlared(false), 450);
  };

  return (
    <div
      className={`helix-aura-avatar relative flex-shrink-0 rounded-full ${sizeClass} ${flared ? "is-flared" : ""} ${hasFire ? `is-${aura.id}` : "is-none"} ${className}`}
      onPointerEnter={() => interactive && hasFire && setFlared(true)}
      onPointerLeave={() => interactive && setFlared(false)}
      onClick={(e) => ignite(e.currentTarget)}
      style={
        {
          "--aura-primary": aura.primary,
          "--aura-secondary": aura.secondary,
          "--aura-glow": aura.glow,
        } as React.CSSProperties
      }
    >
      {hasFire && (
        <>
          <span className="helix-aura-ring" aria-hidden="true" />
          <span className="helix-aura-flames" aria-hidden="true" />
          {aura.id === "helix-overdrive" || aura.id === "amaterasu" || aura.id === "shonen" ? (
            <span className="helix-aura-ring helix-aura-ring--outer" aria-hidden="true" />
          ) : null}
        </>
      )}
      <div className="relative z-10 h-full w-full rounded-full overflow-hidden">
        {children}
      </div>
    </div>
  );
};

export default AuraAvatar;
