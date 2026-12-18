import React, { useRef } from "react";

interface Card3DProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Aceternity-inspired 3D Card Effect.
 * Smooth perspective tilt & specular sheen computed directly on DOM transforms (zero React re-renders).
 * Automatically bypassed on touch devices to preserve 60fps mobile scrolling.
 */
export const Card3D: React.FC<Card3DProps> = ({
  children,
  className = "",
  maxTilt = 8,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const innerRef = useRef<HTMLDivElement>(null);

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && innerRef.current) {
      const rect = event.currentTarget.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * maxTilt * 2;
      const rotX = (0.5 - py) * maxTilt * 2;
      innerRef.current.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.018, 1.018, 1.018)`;
      innerRef.current.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
      innerRef.current.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
      innerRef.current.style.setProperty("--glare-opacity", "1");
    }
    onPointerMove?.(event);
  };

  const handleLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (innerRef.current) {
      innerRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      innerRef.current.style.setProperty("--glare-opacity", "0");
    }
    onPointerLeave?.(event);
  };

  return (
    <div
      className={`card3d-container ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      <div ref={innerRef} className="card3d-inner">
        {children}
        <span className="card3d-glare pointer-events-none" aria-hidden="true" />
      </div>
    </div>
  );
};

export default Card3D;
