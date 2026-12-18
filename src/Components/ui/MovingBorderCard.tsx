import React from "react";

interface MovingBorderCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * Aceternity-inspired Moving Border Card.
 * Smooth rotating conic-gradient gold border filament on GPU transform only.
 */
export const MovingBorderCard: React.FC<MovingBorderCardProps> = ({
  children,
  className = "",
  innerClassName = "",
  ...rest
}) => {
  return (
    <div className={`moving-border-shell ${className}`} {...rest}>
      <span className="moving-border-beam" aria-hidden="true" />
      <div className={`moving-border-inner ${innerClassName}`}>{children}</div>
    </div>
  );
};

export default MovingBorderCard;
