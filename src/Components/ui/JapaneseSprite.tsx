import React from "react";

export type JapaneseSpriteName =
  | "ramen"
  | "flame"
  | "sakura"
  | "torii"
  | "hanabi"
  | "momiji"
  | "yuki"
  | "daruma"
  | "lantern"
  | "fan";

interface JapaneseSpriteProps {
  name: JapaneseSpriteName;
  size?: number;
  className?: string;
  animated?: boolean;
  title?: string;
}

/**
 * Hand-crafted cel-shaded Japanese vector sprites (zero emojis, retina-sharp,
 * 0 KB external load, transparent backgrounds).
 */
export const JapaneseSprite: React.FC<JapaneseSpriteProps> = ({
  name,
  size = 32,
  className = "",
  animated = false,
  title,
}) => {
  const animClass = animated
    ? name === "flame"
      ? "sprite-flicker"
      : name === "lantern" || name === "fan"
        ? "sprite-sway"
        : name === "sakura" || name === "momiji" || name === "yuki"
          ? "sprite-spin-slow"
          : name === "hanabi"
            ? "sprite-pop"
            : "sprite-float"
    : "";

  const ariaProps = title
    ? { role: "img" as const, "aria-label": title }
    : { "aria-hidden": true as const };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`inline-block flex-shrink-0 select-none ${animClass} ${className}`}
      {...ariaProps}
    >
      {name === "ramen" && (
        <g>
          {/* Rising steam curls */}
          <path
            d="M22 20C20 16 24 13 22 9"
            stroke="#fff7e6"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.9"
            className={animated ? "sprite-steam" : ""}
          />
          <path
            d="M32 18C30 14 34 11 32 6"
            stroke="#ffd700"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.9"
            className={animated ? "sprite-steam sprite-steam--delay" : ""}
          />
          <path
            d="M42 20C40 16 44 13 42 9"
            stroke="#fff7e6"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.85"
            className={animated ? "sprite-steam" : ""}
          />
          {/* Chopsticks */}
          <path d="M16 22L54 12" stroke="#d9a066" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 22L54 12" stroke="#2c1d10" strokeWidth="1" strokeLinecap="round" />
          <path d="M19 26L56 17" stroke="#b87d44" strokeWidth="3.2" strokeLinecap="round" />
          {/* Broth */}
          <ellipse cx="32" cy="31" rx="22" ry="7.5" fill="#f59e0b" stroke="#181214" strokeWidth="2.4" />
          {/* Noodles */}
          <path
            d="M17 31C21 27 25 33 29 29C33 25 38 33 44 29"
            stroke="#fde68a"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Egg half */}
          <ellipse cx="42" cy="29" rx="5.5" ry="4" fill="#fffbeb" stroke="#181214" strokeWidth="1.6" />
          <circle cx="42" cy="29" r="2.2" fill="#f97316" />
          {/* Narutomaki swirl */}
          <circle cx="24" cy="29" r="4.6" fill="#fff5f5" stroke="#181214" strokeWidth="1.5" />
          <path
            d="M24 29C24 27.6 26 27.6 26 29C26 30.8 22.5 31 22.5 29"
            stroke="#fb7185"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Scallions */}
          <circle cx="33" cy="30" r="1.8" fill="#4ade80" stroke="#14532d" strokeWidth="0.9" />
          <circle cx="36" cy="27.5" r="1.5" fill="#4ade80" stroke="#14532d" strokeWidth="0.9" />
          {/* Bowl body */}
          <path
            d="M9 31H55C54 46 45 54 32 54C19 54 10 46 9 31Z"
            fill="#dc2626"
            stroke="#140f12"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Gold bowl band */}
          <path d="M11 37H53" stroke="#ffd700" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14 43H50" stroke="#ffd700" strokeWidth="1.4" opacity="0.65" strokeLinecap="round" />
          {/* Cel highlight */}
          <path d="M16 41C17 46 21 49 26 50" stroke="#fca5a5" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          {/* Foot ring */}
          <rect x="24" y="53" width="16" height="4.5" rx="1.8" fill="#991b1b" stroke="#140f12" strokeWidth="2.2" />
        </g>
      )}

      {name === "flame" && (
        <g>
          <path
            d="M32 6C34 17 48 22 48 37C48 48.5 40.8 56 32 56C22.5 56 16 48.2 16 38C16 29 22 24 23 16C26 20 28 22 28 22C28 15 30 10 32 6Z"
            fill="#ef4444"
            stroke="#140d10"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M33 17C35 25 43 29 43 39.5C43 47 38 52 32 52C26 52 21.5 46.8 21.5 40C21.5 33 26.5 29 28 23C30 27 32 25 33 17Z"
            fill="#f59e0b"
          />
          <path
            d="M32 30C35 35 38 38.5 38 43.5C38 47.6 35.3 50.5 32 50.5C28.7 50.5 26 47.6 26 43.5C26 39 29.5 35 32 30Z"
            fill="#fef08a"
          />
          <circle cx="32" cy="44" r="3" fill="#ffffff" opacity="0.9" />
          {/* Rising ember sparks */}
          <circle cx="19" cy="18" r="2.2" fill="#ffd700" />
          <circle cx="47" cy="16" r="1.8" fill="#fb923c" />
        </g>
      )}

      {name === "sakura" && (
        <g transform="translate(32 32)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M0 0C-9 -6 -12 -18 -5 -24C-2 -26 0 -22 0 -20C0 -22 2 -26 5 -24C12 -18 9 -6 0 0Z"
                fill="#fbcfe8"
                stroke="#831843"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M0 -3C-4 -8 -4 -14 -2 -18"
                stroke="#f472b6"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.7"
              />
            </g>
          ))}
          <circle cx="0" cy="0" r="6" fill="#be185d" opacity="0.85" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={`st-${deg}`}
              cx={Math.cos((deg * Math.PI) / 180) * 6.5}
              cy={Math.sin((deg * Math.PI) / 180) * 6.5}
              r="1.6"
              fill="#ffd700"
            />
          ))}
        </g>
      )}

      {name === "torii" && (
        <g>
          {/* Pillars */}
          <rect x="17" y="21" width="6.5" height="33" rx="1.2" fill="#dc2626" stroke="#180f10" strokeWidth="2.2" />
          <rect x="40.5" y="21" width="6.5" height="33" rx="1.2" fill="#dc2626" stroke="#180f10" strokeWidth="2.2" />
          {/* Pillar stone bases */}
          <rect x="15.5" y="50" width="9.5" height="6" rx="1.5" fill="#1f1f26" stroke="#0c0c10" strokeWidth="2" />
          <rect x="39" y="50" width="9.5" height="6" rx="1.5" fill="#1f1f26" stroke="#0c0c10" strokeWidth="2" />
          {/* Lower beam (nuki) */}
          <rect x="10" y="25" width="44" height="5.5" rx="1.5" fill="#ef4444" stroke="#180f10" strokeWidth="2.2" />
          {/* Center tablet (gakuzuka) */}
          <rect x="28" y="15" width="8" height="12" rx="1" fill="#18181f" stroke="#ffd700" strokeWidth="1.8" />
          <circle cx="32" cy="21" r="1.6" fill="#ffd700" />
          {/* Upper beam (kasagi) with curved roof edge */}
          <path
            d="M4 13C14 17 50 17 60 13L57 20C48 22.5 16 22.5 7 20L4 13Z"
            fill="#dc2626"
            stroke="#180f10"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M4 13C14 16.5 50 16.5 60 13L59 10C48 13.5 16 13.5 5 10L4 13Z"
            fill="#17171f"
            stroke="#ffd700"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === "hanabi" && (
        <g transform="translate(32 32)">
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * 30 * Math.PI) / 180;
            const inner = 5;
            const outer = i % 2 === 0 ? 25 : 18;
            const color = i % 3 === 0 ? "#ffd700" : i % 3 === 1 ? "#fb7185" : "#fef08a";
            return (
              <g key={i}>
                <line
                  x1={Math.cos(ang) * inner}
                  y1={Math.sin(ang) * inner}
                  x2={Math.cos(ang) * outer}
                  y2={Math.sin(ang) * outer}
                  stroke={color}
                  strokeWidth={i % 2 === 0 ? "2.8" : "2.1"}
                  strokeLinecap="round"
                />
                <circle
                  cx={Math.cos(ang) * (outer + 2)}
                  cy={Math.sin(ang) * (outer + 2)}
                  r={i % 2 === 0 ? "2.2" : "1.5"}
                  fill="#ffffff"
                />
              </g>
            );
          })}
          <circle cx="0" cy="0" r="5" fill="#ffd700" />
          <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
        </g>
      )}

      {name === "momiji" && (
        <g transform="translate(32 34)">
          <path
            d="M0 19L0 8M0 8L-19 10L-13 2L-23 -8L-11 -9L-12 -18L-4 -12L0 -26L4 -12L12 -18L11 -9L23 -8L13 2L19 10L0 8Z"
            fill="#ea580c"
            stroke="#431407"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M0 6V-20M0 6L-15 -6M0 6L15 -6M0 6L-13 7M0 6L13 7" stroke="#fde047" strokeWidth="1.2" opacity="0.7" />
        </g>
      )}

      {name === "yuki" && (
        <g transform="translate(32 32)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="0" x2="0" y2="-23" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="0" y1="-13" x2="-6" y2="-18" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
              <line x1="0" y1="-13" x2="6" y2="-18" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
              <circle cx="0" cy="-24" r="2" fill="#ffffff" />
            </g>
          ))}
          <circle cx="0" cy="0" r="5" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.8" />
        </g>
      )}

      {name === "daruma" && (
        <g>
          <path
            d="M32 10C47 10 54 22 54 36C54 49 45 56 32 56C19 56 10 49 10 36C10 22 17 10 32 10Z"
            fill="#dc2626"
            stroke="#160f10"
            strokeWidth="2.6"
          />
          {/* Face cutout */}
          <ellipse cx="32" cy="27" rx="14.5" ry="10.5" fill="#fef3c7" stroke="#160f10" strokeWidth="2.2" />
          {/* Bold eyebrows */}
          <path d="M21 23C23 20.5 27 20.5 29 23.5" stroke="#160f10" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M43 23C41 20.5 37 20.5 35 23.5" stroke="#160f10" strokeWidth="2.6" strokeLinecap="round" />
          {/* Determined eyes (one filled, one gold wishing eye) */}
          <circle cx="25.5" cy="28" r="3.4" fill="#160f10" />
          <circle cx="24.5" cy="27" r="1" fill="#ffffff" />
          <circle cx="38.5" cy="28" r="3.4" fill="#ffd700" stroke="#160f10" strokeWidth="1.6" />
          {/* Mustache */}
          <path d="M26 33C29 31.5 35 31.5 38 33" stroke="#160f10" strokeWidth="2" strokeLinecap="round" />
          {/* Gold belly stripes */}
          <path d="M21 44C26 42 38 42 43 44" stroke="#ffd700" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M25 49C29 48 35 48 39 49" stroke="#ffd700" strokeWidth="2" strokeLinecap="round" />
          {/* Cel highlight */}
          <path d="M16 20C14 25 13 31 14 37" stroke="#fca5a5" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
        </g>
      )}

      {name === "lantern" && (
        <g>
          <line x1="32" y1="4" x2="32" y2="12" stroke="#ffd700" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="24" y="11" width="16" height="5" rx="1.5" fill="#1f1f26" stroke="#ffd700" strokeWidth="1.4" />
          <ellipse cx="32" cy="34" rx="16" ry="18" fill="#dc2626" stroke="#140f10" strokeWidth="2.4" />
          <ellipse cx="32" cy="34" rx="11" ry="14" fill="#f97316" opacity="0.45" />
          {/* Ribs */}
          <path d="M17 27H47M16 34H48M17 41H47" stroke="#7f1d1d" strokeWidth="1.4" opacity="0.7" />
          {/* Center kanji-like mark (祭 style simplified diamond) */}
          <rect x="28" y="29" width="8" height="10" rx="2" fill="#ffd700" opacity="0.92" />
          <rect x="24" y="51" width="16" height="5" rx="1.5" fill="#1f1f26" stroke="#ffd700" strokeWidth="1.4" />
          {/* Tassel */}
          <line x1="32" y1="56" x2="32" y2="61" stroke="#ffd700" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {name === "fan" && (
        <g transform="translate(32 48)">
          <path
            d="M0 0L-26 -24A34 34 0 0 1 26 -24Z"
            fill="#ffd700"
            stroke="#1a1408"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M0 0L-15 -31M0 0L0 -34M0 0L15 -31" stroke="#92400e" strokeWidth="1.6" />
          <circle cx="0" cy="-21" r="7" fill="#dc2626" />
          <circle cx="0" cy="0" r="3.5" fill="#1f1f26" stroke="#ffd700" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};

export default JapaneseSprite;
