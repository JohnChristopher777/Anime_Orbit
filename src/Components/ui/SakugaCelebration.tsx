import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "react-toastify";
import JapaneseSprite, { type JapaneseSpriteName } from "./JapaneseSprite";
import { triggerSakugaBurst } from "./SakugaCanvas";
import { resolvePerformanceMode } from "../../utils/performanceMode";

export interface CelebrationDetail {
  message: string;
  sprite?: JapaneseSpriteName;
  accent?: string;
  badge?: string;
  duration?: number;
}

interface ActiveCelebration extends CelebrationDetail {
  id: number;
  sprite: JapaneseSpriteName;
  particles: Array<{
    id: number;
    sprite: JapaneseSpriteName;
    angle: number;
    distance: number;
    size: number;
    rot: number;
    delay: number;
  }>;
}

const CELEBRATION_EVENT = "helix:sakuga-celebration";

export const pickJapaneseMotif = (message: string): {
  sprite: JapaneseSpriteName;
  extras: JapaneseSpriteName[];
  badge: string;
} => {
  const lower = message.toLowerCase();
  if (/drop|dropped|cancel|removed|trash|delet|sad|sorrow/.test(lower)) {
    return {
      sprite: "yuki",
      extras: ["yuki", "lantern", "fan"],
      badge: "DROPPED",
    };
  }
  if (/pause|on-hold|hold/.test(lower)) {
    return {
      sprite: "lantern",
      extras: ["lantern", "yuki", "fan"],
      badge: "PAUSED",
    };
  }
  if (/complete|finish|masterpiece|10\/10|peak|rank|level|badge/.test(lower)) {
    return {
      sprite: "hanabi",
      extras: ["flame", "hanabi", "torii", "fan", "sakura"],
      badge: "MILESTONE",
    };
  }
  if (/episode|chapter|progress|watch|read|ramen|log/.test(lower)) {
    return {
      sprite: "ramen",
      extras: ["ramen", "flame", "sakura", "lantern", "daruma"],
      badge: "UPDATED",
    };
  }
  if (/favou?rite|tier|heart|love|note/.test(lower)) {
    return {
      sprite: "sakura",
      extras: ["sakura", "fan", "hanabi", "lantern", "daruma"],
      badge: "FAVORITE",
    };
  }
  if (/share|copy|link|copied/.test(lower)) {
    return {
      sprite: "torii",
      extras: ["torii", "lantern", "fan", "sakura", "flame"],
      badge: "COPIED",
    };
  }
  if (/sign|login|welcome|restor|cancel/.test(lower)) {
    return {
      sprite: "daruma",
      extras: ["daruma", "sakura", "torii", "lantern", "hanabi"],
      badge: "WELCOME",
    };
  }
  return {
    sprite: "flame",
    extras: ["flame", "ramen", "sakura", "torii", "hanabi"],
    badge: "SAVED",
  };
};

export const triggerSakugaCelebration = (
  message: string,
  options: Omit<CelebrationDetail, "message"> = {},
) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CelebrationDetail>(CELEBRATION_EVENT, {
      detail: { message, ...options },
    }),
  );
};

let seq = 0;

/**
 * Pure borderless frosted liquid-glass Sakuga celebration toast with sprite parade.
 */
export const SakugaCelebration: React.FC = () => {
  const [current, setCurrent] = useState<ActiveCelebration | null>(null);

  useEffect(() => {
    let dismissTimer: number | null = null;

    const show = (detail: CelebrationDetail) => {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const isMobile = window.innerWidth < 768;
      const isLowPerf = resolvePerformanceMode() === "low";
      const motif = pickJapaneseMotif(detail.message || "");
      const mainSprite = detail.sprite || motif.sprite;
      const id = ++seq;
      const count = reduced ? 0 : isLowPerf ? 4 : isMobile ? 6 : 12;

      const particles = Array.from({ length: count }).map((_, i) => ({
        id: i,
        sprite: i === 0 ? mainSprite : motif.extras[i % motif.extras.length],
        angle: -Math.PI + (Math.PI * 2 * (i + 0.5)) / count + (Math.random() - 0.5) * 0.28,
        distance: (isMobile ? 115 : 210) + Math.random() * (isMobile ? 60 : 120),
        size: (isMobile ? 24 : 32) + Math.round(Math.random() * 10),
        rot: (Math.random() - 0.5) * 85,
        delay: 0,
      }));

      setCurrent({
        id,
        message: detail.message,
        sprite: mainSprite,
        badge: detail.badge || motif.badge,
        particles,
      });

      const w = window.innerWidth;
      const y = window.innerHeight * 0.16;
      triggerSakugaBurst(w * 0.5, y, isLowPerf ? "impact" : "slash");
      if (!isLowPerf && !isMobile && !reduced) {
        triggerSakugaBurst(w * 0.36, y + 24, "pulse");
        triggerSakugaBurst(w * 0.64, y + 24, "pulse");
      }

      if (dismissTimer) window.clearTimeout(dismissTimer);
      dismissTimer = window.setTimeout(() => {
        setCurrent((prev) => (prev?.id === id ? null : prev));
      }, detail.duration || 2100);
    };

    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<CelebrationDetail>).detail;
      if (!detail?.message) return;
      show(detail);
    };

    const originalSuccess = toast.success;
    const patchedSuccess = ((content: any, _options?: any) => {
      const message =
        typeof content === "string" || typeof content === "number"
          ? String(content)
          : "Done";
      show({ message });
      return `sakuga-${seq}`;
    }) as typeof toast.success;
    toast.success = patchedSuccess;

    window.addEventListener(CELEBRATION_EVENT, onEvent);
    return () => {
      window.removeEventListener(CELEBRATION_EVENT, onEvent);
      toast.success = originalSuccess;
      if (dismissTimer) window.clearTimeout(dismissTimer);
    };
  }, []);

  return (
    <div
      className="fixed inset-x-0 top-16 sm:top-20 z-[2147483630] pointer-events-none flex flex-col items-center px-3"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence initial={false}>
        {current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center"
          >
            {current.particles.map((p) => (
              <motion.span
                key={p.id}
                aria-hidden="true"
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.2, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  x: Math.cos(p.angle) * p.distance,
                  y: Math.sin(p.angle) * (p.distance * 0.72) + 40,
                  scale: [0.3, 1.15, 1, 0.45],
                  rotate: p.rot,
                }}
                transition={{
                  duration: 0.95,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none absolute"
              >
                <JapaneseSprite name={p.sprite} size={p.size} />
              </motion.span>
            ))}

            <button
              type="button"
              onClick={() => setCurrent(null)}
              data-sakuga="off"
              className="pointer-events-auto relative flex items-center gap-3 rounded-full bg-[#151720] ring-1 ring-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.68)] px-5 py-2.5 cursor-pointer max-w-[min(92vw,420px)]"
            >
              <JapaneseSprite name={current.sprite} size={26} animated={resolvePerformanceMode() !== "low"} />
              <div className="min-w-0 text-left">
                <p className="text-sm font-montserrat font-bold text-white leading-snug break-words">
                  {current.message}
                </p>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SakugaCelebration;
