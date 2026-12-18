import React, { useRef } from "react";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  spotlightColor?: string;
  className?: string;
  as?: "div" | "article" | "section";
}

/**
 * Aceternity-inspired Spotlight Card.
 * Tracks cursor via CSS custom properties directly on the DOM node (zero React re-renders).
 * Automatically inert on touch / reduced-motion devices for lag-free mobile scrolling.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  spotlightColor = "rgba(255, 215, 0, 0.12)",
  className = "",
  as = "div",
  onPointerMove,
  style,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      ref.current.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      ref.current.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      ref.current.style.setProperty("--spot-color", spotlightColor);
    }
    onPointerMove?.(event);
  };

  const Component = as as React.ElementType;

  return (
    <Component
      ref={ref}
      onPointerMove={handlePointerMove}
      style={style}
      className={`aceternity-spotlight ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
};

export default SpotlightCard;
