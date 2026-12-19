import React from "react";
import { motion } from "framer-motion";
import { triggerSakugaBurst, type SakugaEffectType } from "./SakugaCanvas";

interface SakugaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: "primary" | "ghost";
  effect?: SakugaEffectType;
  className?: string;
}

/**
 * Inspired by finktheartist/sakuga-vfx.
 * Clean and restrained at rest; on press executes an anime squash-and-stretch spring
 * and fires a real spark/slash/shard burst on the shared SakugaCanvas layer.
 */
export const SakugaButton: React.FC<SakugaButtonProps> = ({
  children,
  variant = "primary",
  effect = "impact",
  className = "",
  onClick,
  disabled,
  type = "button",
  ...rest
}) => {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Pointer presses already burst instantaneously inside SakugaCanvas pointerdown listener;
    // fire manually here only for keyboard activations (event.detail === 0).
    if (!disabled && event.detail === 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      triggerSakugaBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, effect);
    }
    onClick?.(event);
  };

  const baseStyles =
    variant === "primary"
      ? "bg-[#ffd700] text-[#0c0c10] hover:bg-[#ffe14d] border-0 shadow-[0_8px_24px_rgba(255,215,0,0.22)] hover:shadow-[0_12px_28px_rgba(255,215,0,0.32)]"
      : "frosted-liquid border border-white/15 !text-white hover:!text-[#ffd700] hover:bg-white/[0.12] hover:border-[#ffd700]/45 hover:shadow-[0_10px_28px_rgba(255,215,0,0.16)]";

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      data-sakuga={effect}
      whileHover={disabled ? undefined : { y: -1.5, scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.93, skewX: -2 }}
      transition={{ type: "spring", stiffness: 620, damping: 20 }}
      className={`sakuga-shine relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-4 py-2 text-xs sm:text-sm font-montserrat font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${baseStyles} ${className}`}
      {...(rest as any)}
    >
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </motion.button>
  );
};

export default SakugaButton;
