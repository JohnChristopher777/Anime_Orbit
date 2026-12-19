import React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AutoHeightProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Animate-UI-inspired smooth auto-height reveal for expandable "Show more"
 * sections and detail blocks (respects reduced motion cleanly).
 */
export const AutoHeight: React.FC<AutoHeightProps> = ({
  open,
  children,
  className = "",
}) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={`overflow-hidden ${className}`}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

export default AutoHeight;
