import React from "react";

interface RaijinSpinnerProps {
  size?: number;
  className?: string;
}

/**
 * Itachi Uchiha Awakening Sharingan Spinner:
 * 1. Normal 3-tomoe Sharingan rotates.
 * 2. Center pupil constricts, then expands outward as the 3 tomoe stretch
 *    and fuse into razor-sharp Mangekyō blades.
 */
export const RaijinSpinner: React.FC<RaijinSpinnerProps> = ({
  size = 44,
  className = "",
}) => {
  const gradientId = React.useId();

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-[#09090b] shadow-[0_0_16px_rgba(220,38,38,0.65)] ring-1 ring-red-950/80 flex-shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <defs>
          <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="72%" stopColor="#b91c1c" />
            <stop offset="92%" stopColor="#7f1d1d" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
        </defs>

        {/* Outer dark limbal border */}
        <circle cx="32" cy="32" r="31.5" fill="#09090b" />

        {/* Crimson Sharingan iris */}
        <circle cx="32" cy="32" r="29" fill={`url(#${gradientId})`} />

        {/* Subtle outer iris shadow ring */}
        <circle
          cx="32"
          cy="32"
          r="28.2"
          stroke="#09090b"
          strokeWidth="1.4"
          strokeOpacity="0.65"
        />

        {/* Thin inner iris ring with anime tick marks */}
        <g className="itachi-spin-base">
          <circle
            cx="32"
            cy="32"
            r="22.5"
            stroke="#09090b"
            strokeWidth="1.15"
            strokeOpacity="0.8"
          />
          {Array.from({ length: 18 }).map((_, i) => (
            <line
              key={i}
              x1="32"
              y1="9.5"
              x2="32"
              y2="11.8"
              stroke="#09090b"
              strokeWidth="1"
              strokeOpacity="0.75"
              transform={`rotate(${i * 20} 32 32)`}
            />
          ))}
        </g>

        {/* STAGE 1: Normal 3-Tomoe Ring (expands outward into the Mangekyō blades) */}
        <g className="itachi-normal-ring">
          <circle
            cx="32"
            cy="32"
            r="16.5"
            stroke="#09090b"
            strokeWidth="1.5"
            strokeOpacity="0.85"
          />
          {[0, 120, 240].map((angle) => (
            <g key={angle} transform={`rotate(${angle} 32 32)`}>
              <circle cx="32" cy="15.5" r="4.2" fill="#09090b" />
              <path
                d="M32 11.3 C38.5 11.3, 42.2 16.2, 39.2 21.2 C38.8 17.9, 36.2 16.2, 32.5 16.9 Z"
                fill="#09090b"
              />
            </g>
          ))}
        </g>

        {/* STAGE 2: Razor-Sharp Mangekyō Blades (emerge as the tomoe stretch out) */}
        <g className="itachi-mangekyo-blades">
          {[0, 120, 240].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 32 32)`}
              d="M 25.8 29.6 C 21.8 18.8, 23.8 8.2, 31.6 2.8 C 27.6 10.6, 30.8 19.8, 38.4 29.8 Z"
              fill="#09090b"
            />
          ))}
        </g>

        {/* ANIMATED CENTER PUPIL: Shrinks small -> expands big into Mangekyō hub */}
        <g className="itachi-center-pupil">
          <circle cx="32" cy="32" r="7.2" fill="#09090b" />
          {/* Crimson center pinpoint (appears when center expands into Mangekyō) */}
          <circle
            className="itachi-center-dot"
            cx="32"
            cy="32"
            r="2.3"
            fill="#dc2626"
          />
        </g>
      </svg>
    </span>
  );
};

export default RaijinSpinner;
