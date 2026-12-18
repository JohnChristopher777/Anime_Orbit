import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronUp } from "lucide-react";
import { triggerSakugaBurst } from "./ui/SakugaCanvas";

/**
 * Frosted Liquid-Glass Back-to-Top Capsule.
 * - Replaces invalid h-13 circle with a crisp borderless floating pill
 * - Live vertical progress rail inside the button showing exact scroll depth
 * - Dynamic spring launch + Sakuga slash burst on tap or pull-up
 */
export const ScrollButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [launching, setLaunching] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      setVisible(scrollTop > 280);
      setProgress(Math.min(1, Math.max(0, scrollTop / maxScroll)));
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLaunch = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      triggerSakugaBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, "slash");
    }
    setLaunching(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => setLaunching(false), 380);
  };

  const percent = Math.round(progress * 100);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          ref={buttonRef}
          type="button"
          data-sakuga="slash"
          onClick={handleLaunch}
          initial={{ opacity: 0, y: 20, scale: 0.88 }}
          animate={{ opacity: 1, y: launching ? -12 : 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.88 }}
          whileHover={{ y: -3, scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 460, damping: 24 }}
          aria-label={`Back to top (${percent}% scrolled)`}
          title="Back to top"
          className="scroll-top-pill frosted-liquid fixed bottom-5 right-4 sm:bottom-7 sm:right-7 z-40 inline-flex items-center gap-2 rounded-full pl-2 pr-3.5 py-2 cursor-pointer overflow-hidden"
        >
          {/* Rising liquid-accent fill representing scroll depth */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 opacity-20 transition-[width] duration-150 ease-out"
            style={{
              width: `${percent}%`,
              background: "var(--helix-active-accent, #ffd700)",
            }}
          />

          <span
            className="relative z-10 grid h-7 w-7 flex-shrink-0 place-items-center rounded-full"
            style={{
              background: "var(--helix-active-accent, #ffd700)",
              color: "#111116",
            }}
          >
            <ChevronUp size={16} strokeWidth={2.8} />
          </span>

          <span className="relative z-10 flex flex-col items-start leading-none">
            <span className="font-montserrat text-[11px] font-extrabold uppercase tracking-wider text-white">
              {launching ? "Rising" : "Top"}
            </span>
            <span className="text-[10px] font-semibold text-neutral-300 mt-0.5 tabular-nums">
              {percent}%
            </span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export default ScrollButton;
