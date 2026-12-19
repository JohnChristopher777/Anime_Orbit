import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import RaijinSpinner from "./RaijinSpinner";

export type ButtonState = "idle" | "loading" | "success";

interface StatefulButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  state?: ButtonState;
  loadingLabel?: string;
  successLabel?: string;
  children: React.ReactNode;
}

/**
 * Aceternity-inspired Stateful Button with smooth vertical state slide
 * using the Raijin crest spinner during loading.
 */
export const StatefulButton: React.FC<StatefulButtonProps> = ({
  state = "idle",
  loadingLabel = "Working...",
  successLabel = "Done",
  children,
  className = "",
  disabled,
  ...rest
}) => (
  <button
    type="button"
    disabled={disabled || state === "loading"}
    className={`relative inline-flex items-center justify-center overflow-hidden rounded-full px-5 py-2.5 text-xs sm:text-sm font-montserrat font-bold transition-colors cursor-pointer disabled:opacity-65 ${className}`}
    {...rest}
  >
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={state}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="inline-flex flex-row items-center gap-2 whitespace-nowrap"
      >
        {state === "loading" && <RaijinSpinner size={18} />}
        {state === "success" && <Check size={15} strokeWidth={2.8} />}
        <span className="inline-flex flex-row items-center gap-2">
          {state === "loading" ? loadingLabel : state === "success" ? successLabel : children}
        </span>
      </motion.span>
    </AnimatePresence>
  </button>
);

export default StatefulButton;
