import React, { useEffect, useState } from "react";
import { Ban, Flower2, Leaf, Snowflake, Sun } from "lucide-react";
import {
  readSeasonMode,
  readSeasonSettings,
  resolveSeason,
  SEASON_CHANGE_EVENT,
  SEASON_SETTINGS_EVENT,
  SEASONS,
  setSeasonMode,
  type ResolvedSeason,
  type SeasonMode,
  type SeasonSettings,
} from "../../utils/seasonTheme";
import { DISPLAY_MODE_EVENT, readDisplayMode } from "../../utils/displayMode";
import { triggerSakugaCelebration } from "./SakugaCelebration";
import { PERF_MODE_EVENT, resolvePerformanceMode, type ResolvedPerformanceMode } from "../../utils/performanceMode";

const SEASON_ORDER: SeasonMode[] = ["auto", "spring", "summer", "autumn", "winter", "off"];

interface SeasonParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swaySpeed: number;
  angle: number;
  spin: number;
  opacity: number;
  state: "falling" | "settled" | "slipping";
  settleTimer: number;
  tint: string;
}

interface Ledge {
  left: number;
  right: number;
  top: number;
}

/**
 * Unified 4-Season Atmospheric Particle Canvas:
 * - Spring: curved double-lobed sakura petals drifting on a soft breeze & landing on card ledges
 * - Summer: glowing golden fireflies & sky-cyan hanabi sparks rising & pulsing softly
 * - Autumn: tumbling crimson/amber momiji maple leaves landing on card ledges
 * - Winter: delicate tiny snow motes (0.9–2.2px) accumulating on card ledges & slipping off on scroll
 */
export const SeasonalAtmosphere: React.FC = () => {
  const [mode, setMode] = useState<SeasonMode>(() => readSeasonMode());
  const [settings, setSettings] = useState<SeasonSettings>(() => readSeasonSettings());
  const [perfMode, setPerfMode] = useState<ResolvedPerformanceMode>(() => resolvePerformanceMode());
  const isDay = false;
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onSeason = (e: Event) => {
      const next = (e as CustomEvent<SeasonMode>).detail;
      if (next) setMode(next);
    };
    const onSettings = (e: Event) => {
      const next = (e as CustomEvent<SeasonSettings>).detail;
      if (next) setSettings(next);
    };
    const onPerf = (e: Event) => {
      const next = (e as CustomEvent<{ resolved: ResolvedPerformanceMode }>).detail?.resolved;
      if (next) setPerfMode(next);
    };
    window.addEventListener(SEASON_CHANGE_EVENT, onSeason);
    window.addEventListener(SEASON_SETTINGS_EVENT, onSettings);
    window.addEventListener(PERF_MODE_EVENT, onPerf);
    return () => {
      window.removeEventListener(SEASON_CHANGE_EVENT, onSeason);
      window.removeEventListener(SEASON_SETTINGS_EVENT, onSettings);
      window.removeEventListener(PERF_MODE_EVENT, onPerf);
    };
  }, []);

  const isOff = mode === "off";
  const active: ResolvedSeason = resolveSeason(mode);
  const meta = SEASONS[active];

  useEffect(() => {
    document.documentElement.style.setProperty("--season-accent", isOff ? "#94a3b8" : meta.accent);
    document.documentElement.dataset.season = isOff ? "off" : active;
    document.documentElement.classList.toggle("is-winter-season", !isOff && active === "winter");
  }, [active, isOff, meta.accent]);

  useEffect(() => {
    if (typeof window === "undefined" || isOff) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const isLowPerf = perfMode === "low";
    const baseCount =
      active === "winter"
        ? isLowPerf ? 20 : isMobile ? 38 : 84
        : active === "spring"
          ? isLowPerf ? 12 : isMobile ? 22 : 44
          : active === "autumn"
            ? isLowPerf ? 10 : isMobile ? 20 : 38
            : isLowPerf ? 10 : isMobile ? 18 : 36;
    const count = Math.max(6, Math.round(baseCount * settings.amount));
    const speedMult = settings.speed;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let ledges: Ledge[] = [];
    let lastLedgeScan = 0;

    const scanLedges = () => {
      if (isLowPerf || active === "summer") {
        ledges = [];
        return;
      }
      const nodes = document.querySelectorAll<HTMLElement>(
        ".scroll-panel, .film-strip, .tracker-card, nav > div",
      );
      const next: Ledge[] = [];
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width >= 90 && rect.top >= 4 && rect.top <= height - 20) {
          next.push({ left: rect.left + 8, right: rect.right - 8, top: rect.top });
        }
      });
      ledges = next.slice(0, 18);
    };
    scanLedges();

    const paletteFor = (season: ResolvedSeason): string[] => {
      if (season === "spring") return isDay ? ["#db2777", "#ec4899", "#f472b6"] : ["#f9a8d4", "#fbcfe8", "#fda4af"];
      if (season === "summer") return isDay ? ["#0284c7", "#d97706", "#38bdf8"] : ["#fde047", "#38bdf8", "#fef08a"];
      if (season === "autumn") return isDay ? ["#b91c1c", "#c2410c", "#d97706"] : ["#fb923c", "#f97316", "#ef4444"];
      return isDay ? ["100, 116, 139"] : ["255, 255, 255"];
    };

    const palette = paletteFor(active);

    const makeParticle = (randomY = false): SeasonParticle => {
      const tint = palette[Math.floor(Math.random() * palette.length)];
      if (active === "winter") {
        const size = 0.9 + Math.random() * 1.3;
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -6,
          size,
          speedY: size * 0.28 + 0.24,
          speedX: 0,
          swayAmp: 0.24 + Math.random() * 0.42,
          swaySpeed: 0.006 + Math.random() * 0.014,
          angle: Math.random() * Math.PI * 2,
          spin: 0,
          opacity: (size / 2.2) * 0.6 + 0.18,
          state: "falling",
          settleTimer: 0,
          tint,
        };
      }
      if (active === "summer") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : height + 10,
          size: 1.6 + Math.random() * 2.2,
          speedY: -(0.28 + Math.random() * 0.42),
          speedX: (Math.random() - 0.5) * 0.3,
          swayAmp: 0.5 + Math.random() * 0.65,
          swaySpeed: 0.009 + Math.random() * 0.014,
          angle: Math.random() * Math.PI * 2,
          spin: 0,
          opacity: 0.45 + Math.random() * 0.45,
          state: "falling",
          settleTimer: 0,
          tint,
        };
      }
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        size: active === "spring" ? 3.8 + Math.random() * 3.2 : 4.2 + Math.random() * 3.4,
        speedY: 0.48 + Math.random() * 0.52,
        speedX: 0.24 + Math.random() * 0.38,
        swayAmp: 0.55 + Math.random() * 0.72,
        swaySpeed: 0.012 + Math.random() * 0.016,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.04,
        opacity: isDay ? 0.68 : 0.62,
        state: "falling",
        settleTimer: 0,
        tint,
      };
    };

    const particles: SeasonParticle[] = Array.from({ length: count }, () => makeParticle(true));
    let rafId = 0;
    let lastTime = performance.now();

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      scanLedges();
    };
    const onScroll = () => {
      if (isLowPerf) return;
      particles.forEach((p) => {
        if (p.state === "settled") {
          p.state = "slipping";
          p.speedY = 0.85 + Math.random() * 0.65;
        }
      });
    };

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const drawMapleLeaf = (s: number) => {
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.3, -s * 0.35);
      ctx.lineTo(s * 0.92, -s * 0.48);
      ctx.lineTo(s * 0.48, s * 0.08);
      ctx.lineTo(s * 0.78, s * 0.52);
      ctx.lineTo(s * 0.16, s * 0.44);
      ctx.lineTo(0, s * 0.95);
      ctx.lineTo(-s * 0.16, s * 0.44);
      ctx.lineTo(-s * 0.78, s * 0.52);
      ctx.lineTo(-s * 0.48, s * 0.08);
      ctx.lineTo(-s * 0.92, -s * 0.48);
      ctx.lineTo(-s * 0.3, -s * 0.35);
      ctx.closePath();
      ctx.fill();
    };

    const drawSakuraPetal = (s: number) => {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.75);
      ctx.bezierCurveTo(s * 0.9, -s * 0.9, s * 1.05, s * 0.25, 0, s * 0.95);
      ctx.bezierCurveTo(-s * 1.05, s * 0.25, -s * 0.9, -s * 0.9, 0, -s * 0.75);
      ctx.closePath();
      ctx.fill();
    };

    const render = (now: number) => {
      if (isLowPerf && now - lastTime < 44) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.01, (now - lastTime) / 1000));
      lastTime = now;

      if (!isLowPerf && now - lastLedgeScan > 1800) {
        scanLedges();
        lastLedgeScan = now;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (p.state === "falling") {
          const prevY = p.y;
          p.angle += p.swaySpeed * speedMult;
          p.y += p.speedY * speedMult;
          p.x += (p.speedX + Math.sin(p.angle) * p.swayAmp) * speedMult;

          if (active !== "summer" && Math.random() < (active === "winter" ? 0.44 : 0.2)) {
            for (let j = 0; j < ledges.length; j += 1) {
              const l = ledges[j];
              if (p.x >= l.left && p.x <= l.right && prevY <= l.top && p.y >= l.top) {
                p.y = l.top - p.size * 0.42;
                p.state = "settled";
                p.settleTimer = 2.6 + Math.random() * 4;
                break;
              }
            }
          }
        } else if (p.state === "settled") {
          p.settleTimer -= dt;
          if (p.settleTimer <= 0) {
            p.state = "slipping";
            p.speedY = 0.65 + Math.random() * 0.6;
          }
        } else {
          p.angle += p.swaySpeed * 1.3;
          p.y += p.speedY;
          p.x += Math.sin(p.angle) * (p.swayAmp * 0.65);
        }

        if (active === "summer" ? p.y < -14 : p.y > height + 14 || p.x > width + 22) {
          particles[i] = makeParticle(false);
          continue;
        }

        ctx.save();
        if (active === "winter") {
          ctx.fillStyle = `rgba(${p.tint}, ${p.opacity})`;
          ctx.beginPath();
          if (p.state === "settled") {
            ctx.ellipse(p.x, p.y, p.size * 1.35, p.size * 0.72, 0, 0, Math.PI * 2);
          } else {
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          }
          ctx.fill();
        } else if (active === "summer") {
          const pulse = 0.45 + 0.55 * Math.sin(now * 0.0032 + i * 1.3);
          ctx.globalAlpha = p.opacity * pulse;
          ctx.fillStyle = p.tint;
          if (!isLowPerf) {
            ctx.shadowColor = p.tint;
            ctx.shadowBlur = 8;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (active === "spring") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.state === "settled" ? 0.35 : p.angle + i * 0.4);
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = p.tint;
          drawSakuraPetal(p.size);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.state === "settled" ? 0.2 : p.angle + i * 0.7);
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = p.tint;
          drawMapleLeaf(p.size);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active, isDay, isOff, perfMode, settings.amount, settings.speed]);

  if (isOff) return null;

  return (
    <>
      <div
        className="helix-season-strip fixed inset-x-0 top-0 h-14 z-[35] pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="absolute inset-x-0 top-0 h-12 transition-colors duration-500"
          style={{
            background: `linear-gradient(180deg, color-mix(in srgb, ${meta.accent} 14%, transparent) 0%, transparent 100%)`,
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[2px] transition-colors duration-500"
          style={{
            background: `linear-gradient(90deg, transparent 5%, ${meta.accent} 50%, transparent 95%)`,
            opacity: 0.72,
          }}
        />
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 h-screen w-screen"
      />
    </>
  );
};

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
    if (nextMode === "off") {
      triggerSakugaCelebration("Seasons off", { sprite: "fan", badge: "OFF", duration: 1200 });
      return;
    }
    triggerSakugaCelebration(
      `${nextMode === "auto" ? "Auto · " : ""}${nextMeta.name} (${nextMeta.motif})`,
      {
        sprite: nextMeta.sprite,
        accent: nextMeta.accent,
        badge: "SEASON",
        duration: 1400,
      },
    );
  };

  const isOff = mode === "off";
  const SeasonIcon = isOff
    ? Ban
    : resolved === "spring"
      ? Flower2
      : resolved === "summer"
        ? Sun
        : resolved === "autumn"
          ? Leaf
          : Snowflake;

  return (
    <button
      type="button"
      onClick={cycleSeason}
      className={`aceternity-pill group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-montserrat font-semibold transition-all cursor-pointer whitespace-nowrap ${className}`}
      title="Cycle season (Auto, Spring, Summer, Autumn, Winter, Off)"
      aria-label={`Current season: ${isOff ? "Off" : mode === "auto" ? `Auto (${meta.name})` : meta.name}. Click to switch season.`}
      style={{ "--pill-accent": isOff ? "#94a3b8" : meta.accent } as React.CSSProperties}
    >
      <SeasonIcon
        size={13}
        strokeWidth={2.2}
        className="flex-shrink-0 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110"
        style={{ color: isOff ? "#94a3b8" : meta.accent }}
      />
      <span>{isOff ? "Off" : mode === "auto" ? `Auto · ${meta.name}` : meta.name}</span>
    </button>
  );
};

export default SeasonalAtmosphere;
