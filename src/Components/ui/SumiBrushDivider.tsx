import React from "react";

interface SumiBrushDividerProps {
  className?: string;
  accent?: string;
}

/**
 * Hand-brushed Japanese sumi ink stroke divider SVG (renders crisp on dark obsidian & Classical washi paper).
 */
export const SumiBrushDivider: React.FC<SumiBrushDividerProps> = ({
  className = "",
  accent,
}) => (
  <div className={`w-full overflow-hidden pointer-events-none select-none ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 600 18"
      preserveAspectRatio="none"
      className="h-3.5 w-full opacity-55"
    >
      <path
        d="M2,10 C55,4 125,13 210,8 C295,3 380,14 470,8 C525,5 568,10 598,9 L598,11 C552,13 498,8 425,13 C335,17 245,7 148,13 C80,16 32,12 2,12 Z"
        fill={accent || "var(--helix-active-accent, #ffd700)"}
      />
    </svg>
  </div>
);

export default SumiBrushDivider;
