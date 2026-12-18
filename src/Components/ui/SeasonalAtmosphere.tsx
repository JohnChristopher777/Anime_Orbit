import React, { useEffect, useMemo, useRef, useState } from "react";
import JapaneseSprite from "./JapaneseSprite";
import {
  readSeasonMode,
  resolveSeason,
  SEASON_CHANGE_EVENT,
  SEASONS,
  setSeasonMode,
  type ResolvedSeason,
  type SeasonMode,
} from "../../utils/seasonTheme";
import { triggerSakugaCelebration } from "./SakugaCelebration";

const SEASON_ORDER: SeasonMode[] = ["auto", "spring", "summer", "autumn", "winter"];

/**
 * LeetCode-inspired minimal top seasonal strip.
 * Tiny light flakes/petals settle cleanly along the top edge and scatter softly
 * away from the mouse pointer without cluttering page content below.
 */
export const SeasonalAtmosphere: React.FC = () => {
  const [mode, setMode] = useState<SeasonMode>(() => readSeasonMode());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );
  const stripRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const onSeason = (e: Event) => {
      const next = (e as CustomEvent<SeasonMode>).detail;
      if (next) setMode(next);
    };
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener(SEASON_CHANGE_EVENT, onSeason);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener(SEASON_CHANGE_EVENT, onSeason);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const active: ResolvedSeason = resolveSeason(mode);
  const meta = SEASONS[active];

  useEffect(() => {
    document.documentElement.style.setProperty("--season-accent", meta.accent);
    document.documentElement.dataset.season = active;
  }, [active, meta.accent]);

  const specks = useMemo(() => {
    const count = isMobile ? 14 : 28;
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      leftPct: 2 + ((i * 96) / Math.max(1, count - 1) + (i % 3) * 1.1) % 96,
      topPx: 2 + ((i * 17) % 68),
      size: i % 5 === 0 ? 11 : i % 3 === 0 ? 5 : 3.5,
      isSprite: i % 6 === 0,
      delay: `${-(i * 0.7)}s`,
      duration: `${6 + (i % 4) * 2}s`,
      opacity: i % 6 === 0 ? 0.42 : 0.34,
    }));
  }, [isMobile]);

  // Subtle mouse-interactive scatter across the top edge (pure GPU transform, zero re-renders)
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || isMobile) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (e.clientY > 140) {
        nodeRefs.current.forEach((node) => {
          if (node) node.style.transform = "translate3d(0px, 0px, 0)";
        });
        return;
      }
      const w = window.innerWidth;
      nodeRefs.current.forEach((node, idx) => {
        if (!node) return;
        const speckX = (specks[idx].leftPct / 100) * w;
        const speckY = specks[idx].topPx;
        const dx = speckX - e.clientX;
        const dy = speckY - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
          const push = (1 - dist / 110) * 18;
          node.style.transform = `translate3d(${((dx / dist) * push).toFixed(1)}px, ${((dy / dist) * push).toFixed(1)}px, 0)`;
        } else {
          node.style.transform = "translate3d(0px, 0px, 0)";
        }
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [isMobile, specks]);

  return (
    <div
      ref={stripRef}
      className="helix-season-strip fixed inset-x-0 top-0 h-20 z-[45] pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Crisp minimal top-edge seasonal glow ribbon */}
      <div
        className="absolute inset-x-0 top-0 h-14 transition-colors duration-500"
        style={{
          background: `linear-gradient(180deg, color-mix(in srgb, ${meta.accent} 22%, transparent) 0%, transparent 100%)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[2.5px] transition-colors duration-500"
        style={{
          background: `linear-gradient(90deg, transparent 4%, ${meta.accent} 50%, transparent 96%)`,
          opacity: 0.85,
        }}
      />

      {specks.map((s, idx) => (
        <span
          key={`${active}-${s.id}`}
          ref={(el) => {
            nodeRefs.current[idx] = el;
          }}
          className="helix-top-speck"
          style={{
            left: `${s.leftPct}%`,
            top: `${Math.min(58, s.topPx)}px`,
            opacity: s.isSprite ? 0.72 : 0.62,
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <span
            className="helix-top-speck__drift block"
            style={{
              animationDelay: s.delay,
              animationDuration: s.duration,
            }}
          >
            {s.isSprite ? (
              <JapaneseSprite name={meta.sprite} size={s.size + 3} />
            ) : (
              <span
                className="block rounded-full"
                style={{
                  width: `${s.size + 1}px`,
                  height: `${s.size + 1}px`,
                  background: meta.accent,
                  boxShadow: `0 0 8px ${meta.accent}`,
                }}
              />
            )}
          </span>
        </span>
      ))}
    </div>
  );
};

/**
 * Clean English-first Japanese Season Switcher pill.
 */
export const SeasonSwitcher: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [mode, setMode] = useState<SeasonMode>(() => readSeasonMode());

  useEffect(() => {
    const onSeason = (e: Event) => {
      const next = (e as CustomEvent<SeasonMode>).detail;
      if (next) setMode(next);
    };
    window.addEventListener(SEASON_CHANGE_EVENT, onSeason);
    return () => window.removeEventListener(SEASON_CHANGE_EVENT, onSeason);
  }, []);

  const resolved = resolveSeason(mode);
  const meta = SEASONS[resolved];

  const cycleSeason = () => {
    const nextIdx = (SEASON_ORDER.indexOf(mode) + 1) % SEASON_ORDER.length;
    const nextMode = SEASON_ORDER[nextIdx];
    const nextResolved = resolveSeason(nextMode);
    const nextMeta = SEASONS[nextResolved];
    setMode(nextMode);
    setSeasonMode(nextMode);
    triggerSakugaCelebration(
      `${nextMode === "auto" ? "Auto · " : ""}${nextMeta.name} (${nextMeta.motif})`,
      {
        sprite: nextMeta.sprite,
        accent: nextMeta.accent,
        badge: "SEASON",
        duration: 1800,
      },
    );
  };

  return (
    <button
      type="button"
      onClick={cycleSeason}
      data-sakuga="pulse"
      className={`inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-1.5 text-xs font-montserrat font-bold text-neutral-200 hover:bg-white/[0.15] transition-colors cursor-pointer whitespace-nowrap ${className}`}
      title="Switch top seasonal accent (Auto, Spring, Summer, Autumn, Winter)"
    >
      <JapaneseSprite name={meta.sprite} size={16} />
      <span>{mode === "auto" ? `Auto · ${meta.name}` : meta.name}</span>
    </button>
  );
};

export default SeasonalAtmosphere;
