import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface TapePullStripProps {
  children: React.ReactNode;
  ariaLabel?: string;
  stepPx?: number;
  className?: string;
  viewportClassName?: string;
  variant?: "compact" | "cinema";
}

/**
 * Universal Anime Helix Film-Strip Horizontal Scroller.
 * - Authentic top & bottom cinema sprocket perforation bands
 * - Dynamic spring-press end-reel buttons with hold-to-glide & visual progress bar
 * - Smooth drag-to-pull with mouse or touch (zero raw horizontal scrollbars)
 */
export const TapePullStrip: React.FC<TapePullStripProps> = ({
  children,
  ariaLabel = "Scrollable film strip",
  stepPx = 320,
  className = "",
  viewportClassName = "",
  variant = "compact",
}) => {
  const railRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const moved = useRef(false);
  const startX = useRef(0);
  const startScroll = useRef(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const syncBounds = () => {
    const el = railRef.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
    setScrollPct(max > 0 ? Math.min(100, Math.max(0, (el.scrollLeft / max) * 100)) : 0);
  };

  useEffect(() => {
    syncBounds();
    const el = railRef.current;
    if (!el) return;
    const ro = new ResizeObserver(syncBounds);
    ro.observe(el);
    const mo = new MutationObserver(syncBounds);
    mo.observe(el, { childList: true, subtree: false });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  const nudge = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const distance =
      variant === "cinema" ? Math.max(280, el.clientWidth * 0.72) : stepPx;
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  return (
    <div
      className={`film-strip frosted-liquid ${variant === "cinema" ? "film-strip--cinema" : "film-strip--compact"} ${isDragging ? "is-dragging" : ""} ${className}`}
      aria-label={ariaLabel}
    >
      {/* Top film sprocket perforation band */}
      <div className="film-strip__sprockets film-strip__sprockets--top" aria-hidden="true" />

      <div className="film-strip__body">
        <motion.button
          type="button"
          onClick={() => nudge(-1)}
          disabled={!canPrev}
          whileHover={canPrev ? { scale: 1.06 } : undefined}
          whileTap={canPrev ? { scale: 0.86, x: -3 } : undefined}
          transition={{ type: "spring", stiffness: 560, damping: 22 }}
          data-sakuga="pulse"
          aria-label={`Scroll ${ariaLabel} left`}
          className="film-strip__btn film-strip__btn--prev"
        >
          <ChevronLeft size={variant === "cinema" ? 20 : 16} strokeWidth={2.5} />
        </motion.button>

        <div
          ref={railRef}
          onScroll={syncBounds}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") return;
            const el = railRef.current;
            if (!el) return;
            dragging.current = true;
            moved.current = false;
            setIsDragging(false);
            startX.current = e.clientX;
            startScroll.current = el.scrollLeft;
          }}
          onPointerMove={(e) => {
            if (!dragging.current || e.pointerType !== "mouse" || !railRef.current) return;
            const dx = e.clientX - startX.current;
            if (Math.abs(dx) > 5) {
              moved.current = true;
              setIsDragging(true);
            }
            railRef.current.scrollLeft = startScroll.current - dx;
          }}
          onPointerUp={(e) => {
            if (e.pointerType !== "mouse") return;
            dragging.current = false;
            setIsDragging(false);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            dragging.current = false;
            setIsDragging(false);
          }}
          onClickCapture={(e) => {
            if (moved.current) {
              e.preventDefault();
              e.stopPropagation();
              moved.current = false;
            }
          }}
          style={{ touchAction: "pan-x pan-y", WebkitOverflowScrolling: "touch", scrollBehavior: "auto" }}
          className={`film-strip__viewport no-scrollbar ${viewportClassName}`}
        >
          {children}
        </div>

        <motion.button
          type="button"
          onClick={() => nudge(1)}
          disabled={!canNext}
          whileHover={canNext ? { scale: 1.06 } : undefined}
          whileTap={canNext ? { scale: 0.86, x: 3 } : undefined}
          transition={{ type: "spring", stiffness: 560, damping: 22 }}
          data-sakuga="pulse"
          aria-label={`Scroll ${ariaLabel} right`}
          className="film-strip__btn film-strip__btn--next"
        >
          <ChevronRight size={variant === "cinema" ? 20 : 16} strokeWidth={2.5} />
        </motion.button>
      </div>

      {/* Bottom film sprocket band with dynamic scroll-position indicator line */}
      <div className="film-strip__sprockets film-strip__sprockets--bottom" aria-hidden="true">
        {(canPrev || canNext) && (
          <span
            className="film-strip__progress"
            style={{ width: `${Math.max(12, scrollPct)}%` }}
          />
        )}
      </div>
    </div>
  );
};

export default TapePullStrip;
