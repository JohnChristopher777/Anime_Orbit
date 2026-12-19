import React from "react";
import { motion, type TargetAndTransition } from "framer-motion";

export type AnimateIconPreset =
  | "bell"
  | "flame"
  | "clock"
  | "spin"
  | "sparkle"
  | "compass"
  | "pop"
  | "nudge-left"
  | "nudge-right"
  | "layers"
  | "wiggle";

interface AnimateIconProps {
  children: React.ReactNode;
  animation?: AnimateIconPreset;
  className?: string;
  animateOnMount?: boolean;
}

const HOVER_VARIANTS: Record<AnimateIconPreset, TargetAndTransition> = {
  bell: { rotate: [0, 16, -14, 10, -7, 0], transition: { duration: 0.52, ease: "easeInOut" } },
  flame: { scale: [1, 1.18, 1.06, 1.16, 1], y: [0, -2, 0, -1.5, 0], transition: { duration: 0.48, ease: "easeInOut" } },
  clock: { rotate: [0, -12, 18, 0], scale: 1.08, transition: { duration: 0.4, ease: "easeOut" } },
  spin: { rotate: 180, scale: 1.06, transition: { type: "spring", stiffness: 320, damping: 18 } },
  sparkle: { scale: [1, 1.24, 0.96, 1.12, 1], rotate: [0, 12, -8, 0], transition: { duration: 0.48, ease: "easeOut" } },
  compass: { rotate: [0, 28, -14, 0], scale: 1.1, transition: { duration: 0.46, ease: "easeOut" } },
  pop: { scale: [1, 1.26, 0.95, 1.08], transition: { duration: 0.36, ease: "easeOut" } },
  "nudge-left": { x: [0, -3.5, 0], transition: { duration: 0.32, ease: "easeOut" } },
  "nudge-right": { x: [0, 3.5, 0], transition: { duration: 0.32, ease: "easeOut" } },
  layers: { y: [0, -2.5, 0], scale: 1.08, transition: { duration: 0.34, ease: "easeOut" } },
  wiggle: { rotate: [0, -10, 10, -6, 0], transition: { duration: 0.42, ease: "easeInOut" } },
};

/**
 * Animate-UI-inspired interactive wrapper for Lucide icons.
 * Plays spring micro-choreography on hover, tap, and optional mount.
 */
export const AnimateIcon: React.FC<AnimateIconProps> = ({
  children,
  animation = "pop",
  className = "",
  animateOnMount = false,
}) => (
  <motion.span
    className={`animate-ui-icon inline-flex items-center justify-center flex-shrink-0 ${className}`}
    initial={animateOnMount ? { scale: 0.82, opacity: 0.65 } : false}
    animate={animateOnMount ? { scale: 1, opacity: 1 } : undefined}
    whileHover={HOVER_VARIANTS[animation]}
    whileTap={{ scale: 0.86 }}
    transition={{ type: "spring", stiffness: 520, damping: 22 }}
  >
    {children}
  </motion.span>
);

export default AnimateIcon;
