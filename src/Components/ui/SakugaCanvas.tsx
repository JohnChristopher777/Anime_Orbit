import React, { useEffect, useRef } from "react";
import { resolvePerformanceMode } from "../../utils/performanceMode";

export type SakugaEffectType = "impact" | "slash" | "pulse";

interface BurstEventDetail {
  x: number;
  y: number;
  type?: SakugaEffectType;
  color?: string;
}

const SAKUGA_EVENT = "helix:sakuga-burst";
const INTERACTIVE_SELECTOR = [
  "button:not(:disabled)",
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]',
  'a[class*="btn"]',
  'a[class*="cta"]',
  ".hero-action",
  ".sakuga-shine",
  ".helix-link",
  ".genre-rail-button",
  ".franchise-page__more",
].join(", ");

/**
 * Triggers an anime sakuga VFX burst on the shared page-wide canvas layer.
 * Zero React re-renders; safe to call from any button, card, or handler.
 */
export const triggerSakugaBurst = (
  x: number,
  y: number,
  type: SakugaEffectType = "impact",
  color = "#ffd700",
) => {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  window.dispatchEvent(
    new CustomEvent<BurstEventDetail>(SAKUGA_EVENT, {
      detail: { x, y, type, color },
    }),
  );
};

export const triggerSakugaFromElement = (
  element: HTMLElement | null | undefined,
  type: SakugaEffectType = "impact",
  color = "#ffd700",
) => {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  triggerSakugaBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, type, color);
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "shard" | "spark" | "streak";
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Slash {
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
}

const classifyElement = (el: HTMLElement): SakugaEffectType | null => {
  const explicit = el.closest("[data-sakuga]")?.getAttribute("data-sakuga");
  if (explicit === "off" || explicit === "none") return null;
  if (explicit === "slash" || explicit === "impact" || explicit === "pulse") {
    return explicit;
  }

  const tag = el.tagName;
  const classText = typeof el.className === "string" ? el.className : "";
  const typeAttr = el.getAttribute("type");

  if (
    typeAttr === "submit" ||
    classText.includes("bg-[#ffd700]") ||
    classText.includes("hero-action") ||
    classText.includes("is-primary") ||
    classText.includes("franchise-page__more")
  ) {
    return "slash";
  }

  if (el.getAttribute("role") === "tab" || classText.includes("sakuga-shine")) {
    return "impact";
  }

  if (tag === "A") {
    return "pulse";
  }

  const rect = el.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0 && Math.max(rect.width, rect.height) <= 44) {
    return "pulse";
  }

  return "impact";
};

/**
 * Shared page-wide Sakuga VFX HTML5 Canvas.
 * Auto-triggers context-aware bursts (slash / impact / pulse) on every interactive
 * button, tab, and CTA press across the app while sleeping at 0% CPU when idle.
 */
export const SakugaCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: Particle[] = [];
    const rings: Ring[] = [];
    const slashes: Slash[] = [];
    const flashes: Flash[] = [];
    let rafId: number | null = null;
    let lastTime = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const spawn = ({ x, y, type = "impact", color = "#ffd700" }: BurstEventDetail) => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const isMobile = window.innerWidth < 768;
      const isLow = resolvePerformanceMode() === "low";
      const scale = isLow ? 0.55 : isMobile ? 0.65 : 1;

      if (type === "pulse") {
        rings.push({ x, y, radius: 6, maxRadius: 48 * scale, life: 0, maxLife: 0.28, color });
        const sparkCount = isMobile ? 3 : 5;
        for (let i = 0; i < sparkCount; i += 1) {
          const ang = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.4;
          const speed = (78 + Math.random() * 72) * scale;
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            size: 1.5 + Math.random() * 1.4,
            rot: ang,
            vrot: 0,
            life: 0,
            maxLife: 0.22 + Math.random() * 0.1,
            color: i % 2 === 0 ? color : "#fff7cc",
            kind: "spark",
          });
        }
        return;
      }

      if (type === "slash") {
        const baseAngle = -0.55 + (Math.random() - 0.5) * 0.55;
        slashes.push({
          x,
          y,
          angle: baseAngle,
          radius: 48 * scale,
          life: 0,
          maxLife: 0.23,
          color,
        });
        slashes.push({
          x,
          y,
          angle: baseAngle + Math.PI * 0.18,
          radius: 34 * scale,
          life: 0,
          maxLife: 0.19,
          color: "#fff8d6",
        });
        flashes.push({
          x,
          y,
          radius: 26 * scale,
          life: 0,
          maxLife: 0.14,
          color: "#ffffff",
          rot: baseAngle,
        });
        rings.push({ x, y, radius: 8, maxRadius: 64 * scale, life: 0, maxLife: 0.26, color });

        const sparkCount = isLow ? 4 : isMobile ? 6 : 12;
        for (let i = 0; i < sparkCount; i += 1) {
          const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.3;
          const speed = (165 + Math.random() * 165) * scale;
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            size: 2.1 + Math.random() * 2.2,
            rot: ang,
            vrot: 0,
            life: 0,
            maxLife: 0.26 + Math.random() * 0.13,
            color: i % 3 === 0 ? "#ffffff" : color,
            kind: i % 4 === 0 ? "streak" : "spark",
          });
        }
        const shardCount = isLow ? 0 : isMobile ? 2 : 5;
        for (let i = 0; i < shardCount; i += 1) {
          const ang = Math.random() * Math.PI * 2;
          const speed = (95 + Math.random() * 120) * scale;
          particles.push({
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 48,
            size: (4 + Math.random() * 4.5) * scale,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 16,
            life: 0,
            maxLife: 0.34 + Math.random() * 0.16,
            color: i % 2 === 0 ? color : "#fff3b0",
            kind: "shard",
          });
        }
        return;
      }

      // Impact: star flash + expanding shock ring + radial speed streaks + Yutapon shards
      flashes.push({
        x,
        y,
        radius: 19 * scale,
        life: 0,
        maxLife: 0.12,
        color: "#fffbe6",
        rot: Math.random() * Math.PI,
      });
      rings.push({ x, y, radius: 6, maxRadius: 54 * scale, life: 0, maxLife: 0.25, color });
      const sparkCount = isLow ? 3 : isMobile ? 5 : 10;
      for (let i = 0; i < sparkCount; i += 1) {
        const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.24;
        const speed = (120 + Math.random() * 145) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          size: 1.9 + Math.random() * 2.2,
          rot: ang,
          vrot: 0,
          life: 0,
          maxLife: 0.24 + Math.random() * 0.13,
          color: i % 3 === 0 ? "#ffffff" : color,
          kind: i % 3 === 0 ? "streak" : "spark",
        });
      }

      const shardCount = isLow ? 0 : isMobile ? 2 : 4;
      for (let i = 0; i < shardCount; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const speed = (70 + Math.random() * 105) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 36,
          size: (3.6 + Math.random() * 3.8) * scale,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 14,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.15,
          color: i % 2 === 0 ? color : "#fff3b0",
          kind: "shard",
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Draw brief 4-point impact flashes (keyframe hit flare)
      for (let i = flashes.length - 1; i >= 0; i -= 1) {
        const f = flashes[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          flashes.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        const alpha = (1 - t) * 0.92;
        const outer = f.radius * (0.75 + t * 0.55);
        const inner = Math.max(1.2, outer * 0.16 * (1 - t * 0.5));
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const r = k % 2 === 0 ? outer : inner;
          const a = (Math.PI * k) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw expanding shockwave rings
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(0.8, 3.4 * (1 - t));
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius + (r.maxRadius - r.radius) * eased, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw crescent katana slash arcs
      for (let i = slashes.length - 1; i >= 0; i -= 1) {
        const s = slashes[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          slashes.splice(i, 1);
          continue;
        }
        const t = s.life / s.maxLife;
        const arcSpan = Math.PI * (0.95 + t * 0.48);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle + t * 1.45);
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1, 5.2 * (1 - t));
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.85 + t * 0.36), -arcSpan / 2, arcSpan / 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(0.5, 2 * (1 - t));
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (0.85 + t * 0.36), -arcSpan / 2.6, arcSpan / 2.6);
        ctx.stroke();
        ctx.restore();
      }

      // Draw sparks, speed streaks & tumbling Yutapon shards
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.91;
        p.vy *= 0.91;
        if (p.kind === "shard") p.vy += 265 * dt;
        p.rot += p.vrot * dt;

        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.kind === "streak") {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.size * 5.2, 0);
          ctx.lineTo(-p.size * 3.8, p.size * 0.65);
          ctx.lineTo(-p.size * 3.8, -p.size * 0.65);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === "spark") {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 2.2, -p.size * 0.42, p.size * 4.4, p.size * 0.84);
        } else {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#09090d";
          ctx.lineWidth = 1;
          const half = p.size / 2;
          ctx.fillRect(-half, -half, p.size, p.size);
          ctx.strokeRect(-half, -half, p.size, p.size);
        }
        ctx.restore();
      }

      if (flashes.length || rings.length || slashes.length || particles.length) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTime = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onBurst = (event: Event) => {
      const detail = (event as CustomEvent<BurstEventDetail>).detail;
      if (!detail) return;
      spawn(detail);
      ensureLoop();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button > 0) return;
      const rawTarget = event.target as HTMLElement | null;
      if (!rawTarget) return;
      if (rawTarget.closest("input, textarea, select, [contenteditable='true']")) return;
      const target = rawTarget.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!target) return;
      const mode = classifyElement(target);
      if (!mode) return;
      spawn({ x: event.clientX, y: event.clientY, type: mode });
      ensureLoop();
    };

    window.addEventListener(SAKUGA_EVENT, onBurst);
    document.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener(SAKUGA_EVENT, onBurst);
      document.removeEventListener("pointerdown", onPointerDown);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[2147483640] pointer-events-none w-full h-full"
    />
  );
};

export default SakugaCanvas;
