import React, { useEffect, useRef, useState } from "react";
import { useCachedArtUrls } from "../../utils/cachedMediaArt";
import { PERF_MODE_EVENT, resolvePerformanceMode, type ResolvedPerformanceMode } from "../../utils/performanceMode";

const EDGE_SLOTS = [
  "helix-edge-art helix-edge-art--tl",
  "helix-edge-art helix-edge-art--tr",
  "helix-edge-art helix-edge-art--bl",
  "helix-edge-art helix-edge-art--br",
];

/**
 * AnimeHelix True Rotating 3D-Projected DNA Double-Helix Background:
 * - Paired gold (#ffd700) & crimson/slate strands twisting gently with base-pair rungs
 * - Lightweight HTML5 Canvas, zero purple AI-slop glow, low node budget on mobile
 * - Respects prefers-reduced-motion (renders static helix frame)
 */
export const HelixOrbitalBackground: React.FC = () => {
  const cachedArt = useCachedArtUrls(4);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [perfMode, setPerfMode] = useState<ResolvedPerformanceMode>(() => resolvePerformanceMode());

  useEffect(() => {
    const onPerf = (e: Event) => {
      const next = (e as CustomEvent<{ resolved: ResolvedPerformanceMode }>).detail?.resolved;
      if (next) setPerfMode(next);
    };
    window.addEventListener(PERF_MODE_EVENT, onPerf);
    return () => window.removeEventListener(PERF_MODE_EVENT, onPerf);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rungs = isMobile ? 22 : 34;
    let phase = 0;
    let rafId = 0;

    const drawHelix = () => {
      ctx.clearRect(0, 0, width, height);
      const centerX = isMobile ? width * 0.5 : width * 0.78;
      const amplitude = isMobile ? Math.min(96, width * 0.25) : 138;
      const stepY = (height + 160) / rungs;
      const tilt = isMobile ? -0.1 : -0.18;

      ctx.save();
      ctx.translate(centerX, height / 2);
      ctx.rotate(tilt);

      for (let i = 0; i < rungs; i += 1) {
        const y = -height / 2 - 80 + i * stepY;
        const t = i * 0.3 + phase;
        const s1 = Math.sin(t);
        const c1 = Math.cos(t);
        const x1 = s1 * amplitude;
        const x2 = -s1 * amplitude;
        const depth1 = (c1 + 1) * 0.5;
        const depth2 = 1 - depth1;

        // Base-pair rung connecting the two strands
        ctx.strokeStyle = `rgba(255, 215, 0, ${(0.08 + 0.14 * Math.abs(s1)).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();

        // Strand A node (gold)
        ctx.fillStyle = `rgba(255, 215, 0, ${(0.18 + depth1 * 0.38).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x1, y, 2.4 + depth1 * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Strand B node (warm crimson)
        ctx.fillStyle = `rgba(244, 63, 94, ${(0.15 + depth2 * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x2, y, 2.4 + depth2 * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    drawHelix();

    if (!reduced && perfMode === "full") {
      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        phase += dt * 0.42;
        drawHelix();
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    const onResize = () => {
      resize();
      drawHelix();
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [perfMode]);

  return (
    <div
      className="helix-bg-scene fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      <div className="helix-bg-base" />

      {perfMode === "full" && cachedArt.length > 0 && (
        <div className="helix-edge-mosaic hidden md:block">
          {cachedArt.map((url, idx) => (
            <div key={`${url}-${idx}`} className={EDGE_SLOTS[idx % EDGE_SLOTS.length]}>
              <img src={url} alt="" decoding="async" loading="lazy" />
            </div>
          ))}
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none opacity-85"
      />

      <div className="helix-bg-vignette" />
    </div>
  );
};

export default HelixOrbitalBackground;
