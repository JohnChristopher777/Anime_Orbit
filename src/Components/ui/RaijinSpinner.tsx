import React from "react";

interface RaijinSpinnerProps {
  size?: number;
  className?: string;
}

/**
 * Authentic 3-tomoe Sharingan spinner:
 * Uses your existing `itachi-tomoe-ring` & `itachi-tomoe-item` CSS classes
 * over a deep crimson radial iris and dark limbal border.
 */
export const RaijinSpinner: React.FC<RaijinSpinnerProps> = ({
  size = 36,
  className = "",
}) => {
  const gradientId = React.useId();

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-[#09090b] shadow-[0_0_14px_rgba(220,38,38,0.55)] ring-1 ring-red-950/80 flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <defs>
          <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="68%" stopColor="#dc2626" />
            <stop offset="90%" stopColor="#991b1b" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
        </defs>

        {/* Outer dark limbal ring */}
        <circle cx="32" cy="32" r="31" fill="#09090b" />

        {/* Crimson Sharingan iris */}
        <circle cx="32" cy="32" r="28.5" fill={`url(#${gradientId})`} />

        {/* Subtle inner iris depth ring */}
        <circle
          cx="32"
          cy="32"
          r="27.5"
          stroke="#450a0a"
          strokeWidth="1.5"
          strokeOpacity="0.6"
        />

        {/* Center pupil */}
        <circle cx="32" cy="32" r="4.8" fill="#09090b" />

        {/* Uses your existing .itachi-tomoe-ring class (transform-origin: 32px 32px) */}
        <g className="itachi-tomoe-ring">
          <circle
            cx="32"
            cy="32"
            r="16.5"
            stroke="#09090b"
            strokeWidth="1.7"
            strokeOpacity="0.8"
          />

          {[0, 120, 240].map((angle, idx) => (
            <g key={angle} transform={`rotate(${angle} 32 32)`}>
              {/* Uses your existing .itachi-tomoe-item classes (transform-origin: 32px 15.5px) */}
              <g className={`itachi-tomoe-item itachi-tomoe-item--${idx + 1}`}>
                <circle cx="32" cy="15.5" r="4.4" fill="#09090b" />
                <path
                  d="M32 11.1 C38.5 11.1, 42.2 16.2, 39.2 21.2 C38.8 17.9, 36.2 16.2, 32.5 16.9 Z"
                  fill="#09090b"
                />
              </g>
            </g>
          ))}
        </g>
      </svg>
    </span>
  );
};

export default RaijinSpinner;
