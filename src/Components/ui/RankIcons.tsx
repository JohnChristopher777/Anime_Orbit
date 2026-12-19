import React from "react";

export type RankIconId =
  | "newcomer"
  | "wanderer"
  | "disciple"
  | "ronin"
  | "shogun"
  | "sage"
  | "legend"
  | "apex";

/**
 * Crisp single-color currentColor sumi-e brush-stripe & kamon SVG emblems.
 * Adapts cleanly to light/dark surfaces and tints to var(--aura-primary) when active.
 */
export const RankIcon: React.FC<{ id: RankIconId; className?: string }> = ({
  id,
  className = "w-5 h-5",
}) => {
  switch (id) {
    case "newcomer":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.2C6.8 3.2 3 7.1 3 12.1c0 4.9 4 8.7 9 8.7 4.4 0 8.1-3.1 8.8-7.3"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M17.5 5.2c1.4 1.1 2.4 2.6 2.9 4.3"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      );

    case "wanderer":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M7.5 19.5c-.6-4.5.3-8.8 1.5-12.5.4 4.2.2 8.4-.5 12.5h-1z" />
          <path d="M11.6 20.5c-.7-5.8.2-11.5 1.8-16.5.5 5.5.2 11-.6 16.5h-1.2z" />
          <path d="M15.7 18.5c-.5-3.8.2-7.5 1.3-10.8.4 3.6.1 7.2-.4 10.8h-.9z" />
        </svg>
      );

    case "disciple":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg} 12 12)`}
              d="M12 10.2C10.5 7.5 9.8 5 11.1 3.3L12 4.6l.9-1.3C14.2 5 13.5 7.5 12 10.2z"
            />
          ))}
          <circle cx="12" cy="12" r="1.4" />
        </svg>
      );

    case "ronin":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 17.5C7 10 13.5 5.5 19.5 4.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M4.5 6.5C10.5 7.5 17 12 19.5 19.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M7 19.5c2-3.5 5.5-6.2 10-7.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      );

    case "shogun":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M3.5 6.5L12 14.2l8.5-7.7-2.2-.8L12 11.2 5.7 5.7l-2.2.8z" />
          <path d="M6.5 12.2L12 17.5l5.5-5.3-1.8-.6L12 15l-3.7-3.4-1.8.6z" />
          <path d="M11.1 3.5h1.8L12 8.8l-.9-5.3z" />
        </svg>
      );

    case "sage":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5C9.2 7.2 7.5 11.2 8.2 16c.3 2.3 1.8 4.2 3.8 5 2-.8 3.5-2.7 3.8-5 .7-4.8-1-8.8-3.8-13.5zm0 7.2c1.2 2.4 1.8 4.5 1.4 6.8-.2 1.1-.8 2-1.4 2.4-.6-.4-1.2-1.3-1.4-2.4-.4-2.3.2-4.4 1.4-6.8z" />
          <path d="M5.5 10.5c-.8 2.8-.6 5.6.8 8 .5-2.5.4-5.2-.8-8z" />
          <path d="M18.5 10.5c.8 2.8.6 5.6-.8 8-.5-2.5.4-5.2.8-8z" />
        </svg>
      );

    case "legend":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5.2" stroke="currentColor" strokeWidth="2.4" />
          <path
            d="M12 2.2v2.3M12 19.5v2.3M2.2 12h2.3M19.5 12h2.3M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "apex":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 3c0 4.5 11 4.5 11 9s-11 4.5-11 9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M17.5 3c0 4.5-11 4.5-11 9s11 4.5 11 9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M8.5 7.5h7M8.5 16.5h7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export default RankIcon;
