import React from "react";
import { motion, useScroll, useSpring } from "framer-motion";

/**
 * Aceternity-inspired Tracing Beam scroll indicator.
 * Fixed subtle gold helix rail on the left edge (desktop only) driven purely by GPU scaleY.
 */
export const TracingBeam: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      className="hidden xl:block fixed left-3 top-24 bottom-24 w-[2px] z-30 pointer-events-none rounded-full bg-white/[0.07]"
      aria-hidden="true"
    >
      <motion.div
        style={{ scaleY, transformOrigin: "top" }}
        className="w-full h-full rounded-full bg-gradient-to-b from-[#ffd700] via-[#fff2a8] to-[#ffae00] shadow-[0_0_12px_rgba(255,215,0,0.65)]"
      />
    </div>
  );
};

export default TracingBeam;
