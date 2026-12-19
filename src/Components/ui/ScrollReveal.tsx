import React from "react";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Pass-through wrapper (scroll-hiding reveal animations removed so long lists
 * like Watchlist, Home, and Profile stay 100% visible with zero pop-in/out flicker).
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({ children, className = "" }) => (
  <div className={className || undefined}>{children}</div>
);

export default ScrollReveal;
