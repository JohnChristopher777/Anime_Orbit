import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import {
  applyDisplayMode,
  DISPLAY_MODE_EVENT,
  readDisplayMode,
  type DisplayMode,
} from "../../utils/displayMode";
import { triggerSakugaCelebration } from "./SakugaCelebration";

/**
 * Classic sliding Day / Night toggle switch (single-line, zero wrapping, borderless liquid glass).
 */
export const DayModeToggle: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [mode, setMode] = useState<DisplayMode>(() => readDisplayMode());

  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<DisplayMode>).detail;
      if (next) setMode(next);
    };
    window.addEventListener(DISPLAY_MODE_EVENT, onChange);
    return () => window.removeEventListener(DISPLAY_MODE_EVENT, onChange);
  }, []);

  const isDay = mode === "classical";

  const toggle = () => {
    const next: DisplayMode = isDay ? "night" : "classical";
    setMode(next);
    applyDisplayMode(next, true);
    triggerSakugaCelebration(isDay ? "Night mode" : "Day mode", {
      sprite: isDay ? "lantern" : "fan",
      badge: isDay ? "NIGHT" : "DAY",
      duration: 1600,
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDay}
      aria-label={`Switch to ${isDay ? "night" : "day"} mode`}
      onClick={toggle}
      data-sakuga="pulse"
      className={`inline-flex items-center gap-2 whitespace-nowrap cursor-pointer select-none ${className}`}
    >
      <span
        className="relative flex h-7 w-12 flex-shrink-0 items-center rounded-full p-0.5 transition-colors duration-200"
        style={{
          background: isDay
            ? "rgba(184, 50, 30, 0.22)"
            : "rgba(255, 255, 255, 0.14)",
          boxShadow: isDay
            ? "inset 0 1px 3px rgba(28,24,20,0.2)"
            : "inset 0 1px 3px rgba(0,0,0,0.45)",
        }}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 520, damping: 32 }}
          className="grid h-6 w-6 place-items-center rounded-full shadow-md"
          style={{
            marginLeft: isDay ? "auto" : "0px",
            background: isDay ? "#ffffff" : "#18181f",
            color: isDay ? "#b8321e" : "#ffd700",
          }}
        >
          {isDay ? <Sun size={13} strokeWidth={2.4} /> : <Moon size={13} strokeWidth={2.4} />}
        </motion.span>
      </span>
      <span
        className="text-xs font-montserrat font-semibold whitespace-nowrap"
        style={{ color: isDay ? "#1c1814" : "#e4e4ec" }}
      >
        {isDay ? "Day" : "Night"}
      </span>
    </button>
  );
};

export default DayModeToggle;
