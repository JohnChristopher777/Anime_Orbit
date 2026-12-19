import React, { useEffect, useRef, useState } from "react";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Ghost-of-Tsushima-inspired subtle vertical scroll emerge/fade wrapper.
 * Uses IntersectionObserver with GPU transform + opacity; disabled under prefers-reduced-motion.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({ children, className = "" }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`helix-scroll-emerge ${visible ? "is-visible" : ""} ${className}`}>
      {children}
    </div>
  );
};

export default ScrollReveal;
