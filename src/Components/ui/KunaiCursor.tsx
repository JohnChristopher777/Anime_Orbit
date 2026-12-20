import React, { useEffect, useRef } from "react";
import {
  AURA_CHANGE_EVENT,
  getAuraById,
  readSavedAura,
  type ProfileAura,
  type ProfileAuraId,
} from "../../utils/profileAura";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  angle: number;
  spin: number;
  color: string;
  kind: "circle" | "petal" | "star" | "bolt" | "diamond";
}

/**
 * Tier-reactive desktop cursor with distinct aura VFX per equipped Profile Aura:
 * Sumi dust, Hearth embers, Sakura petals, Kitsune wisps, Raijin lightning arcs,
 * Guren magma sparks, Amaterasu starlight, and Densetsu chromatic star-shatter.
 * Strictly pointer-events: none, inert on touch devices and prefers-reduced-motion.
 */
export const KunaiCursor: React.FC = () => {
  const pointerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduced.matches) return;

    const el = pointerRef.current;
    if (!el) return;

    let activeAura: ProfileAura = getAuraById(readSavedAura());
    const onAuraChange = (e: Event) => {
      const nextId = (e as CustomEvent<ProfileAuraId>).detail;
      activeAura = getAuraById(nextId);
    };
    window.addEventListener(AURA_CHANGE_EVENT, onAuraChange);

    const canvas = document.createElement("canvas");
    canvas.className = "helix-cursor-sparks fixed inset-0 w-full h-full pointer-events-none z-[2147483646]";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const particles: Particle[] = [];
    let curX = -100;
    let curY = -100;
    let mouseX = -100;
    let mouseY = -100;
    let curW = 14;
    let curH = 14;
    let curR = 999;
    let tgtW = 14;
    let tgtH = 14;
    let tgtR = 999;
    let snappedEl: HTMLElement | null = null;
    let mode: "dot" | "snap" | "text" = "dot";
    let pressed = false;
    let visible = false;
    let lastSpawn = 0;
    let lastFrame = performance.now();
    let rafId: number | null = null;

    document.body.classList.add("has-macos-dot");

    const pickColor = (aura: ProfileAura) => {
      return Math.random() > 0.45 ? aura.primary : aura.secondary;
    };

    const spawnBurst = (x: number, y: number, count: number) => {
      const eff = activeAura.cursorEffect;
      for (let i = 0; i < count; i += 1) {
        if (particles.length >= 48) break;
        const a = Math.random() * Math.PI * 2;
        const baseSpeed = eff === "helix" ? 55 + Math.random() * 85 : eff === "lightning" ? 45 + Math.random() * 65 : 18 + Math.random() * 38;
        let vx = Math.cos(a) * baseSpeed;
        let vy = Math.sin(a) * baseSpeed;
        let kind: Particle["kind"] = "circle";
        let size = 2.2 + Math.random() * 2.4;
        let maxLife = 0.42 + Math.random() * 0.3;

        if (eff === "ember" || eff === "magma") {
          vy = -(eff === "magma" ? 42 : 24) - Math.random() * 32;
          vx = (Math.random() - 0.5) * 28;
          kind = eff === "magma" ? "diamond" : "circle";
          size = eff === "magma" ? 3.2 : 2.3;
        } else if (eff === "petal") {
          vx = 18 + Math.random() * 22;
          vy = 16 + Math.random() * 18;
          kind = "petal";
          size = 4 + Math.random() * 2.5;
          maxLife = 0.72 + Math.random() * 0.35;
        } else if (eff === "wisp") {
          kind = "circle";
          size = 3.2 + Math.random() * 2;
          maxLife = 0.58 + Math.random() * 0.25;
        } else if (eff === "lightning") {
          kind = "bolt";
          size = 7 + Math.random() * 7;
          maxLife = 0.2 + Math.random() * 0.14;
        } else if (eff === "starlight") {
          kind = "star";
          size = 4.5 + Math.random() * 3.5;
          maxLife = 0.48 + Math.random() * 0.25;
        } else if (eff === "helix") {
          // Twin-color spiraling sparks (crimson + violet) for Helix Overdrive
          const strandAngle = a + (i % 2 === 0 ? 0 : Math.PI);
          vx = Math.cos(strandAngle) * (36 + Math.random() * 48);
          vy = Math.sin(strandAngle) * (36 + Math.random() * 48);
          kind = i % 2 === 0 ? "star" : "diamond";
          size = 3.8 + Math.random() * 3.2;
          maxLife = 0.55 + Math.random() * 0.28;
        } else {
          size = 1.6 + Math.random() * 1.4;
          maxLife = 0.38 + Math.random() * 0.22;
        }

        particles.push({
          x,
          y,
          vx,
          vy,
          size,
          life: 0,
          maxLife,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 6,
          color: pickColor(activeAura),
          kind,
        });
      }
    };

    const drawParticle = (p: Particle, remain: number) => {
      if (!ctx) return;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.max(0, remain);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;

      if (p.kind === "petal") {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "diamond") {
        const s = p.size * remain;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.7, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "star") {
        const s = p.size * (0.4 + 0.6 * remain);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.26, -s * 0.26);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.26, s * 0.26);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.26, s * 0.26);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.26, -s * 0.26);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "bolt") {
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.5, -p.size * 0.25);
        ctx.lineTo(-p.size * 0.08, 0.1 * p.size);
        ctx.lineTo(p.size * 0.12, -p.size * 0.18);
        ctx.lineTo(p.size * 0.55, p.size * 0.28);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, p.size * remain), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - lastFrame) / 1000));
      lastFrame = now;

      let tgtX = mouseX;
      let tgtY = mouseY;
      if (mode === "text") {
        tgtW = 2;
        tgtH = 20;
        tgtR = 99;
      } else if (mode === "snap" && snappedEl && document.contains(snappedEl)) {
        const rect = snappedEl.getBoundingClientRect();
        const stillInside =
          rect.width > 0 &&
          rect.height > 0 &&
          mouseX >= rect.left - 4 &&
          mouseX <= rect.right + 4 &&
          mouseY >= rect.top - 4 &&
          mouseY <= rect.bottom + 4;

        if (!stillInside) {
          snappedEl = null;
          mode = "dot";
          tgtW = 14;
          tgtH = 14;
          tgtR = 999;
        } else {
          tgtX = rect.left + rect.width / 2;
          tgtY = rect.top + rect.height / 2;
          const isCircular = Math.abs(rect.width - rect.height) <= 10 && rect.width <= 56;
          if (isCircular) {
            const diam = Math.max(rect.width, rect.height) + 6;
            tgtW = diam;
            tgtH = diam;
            tgtR = 999;
          } else {
            tgtW = Math.min(300, rect.width + 6);
            tgtH = Math.min(68, rect.height + 6);
            const rad = parseFloat(window.getComputedStyle(snappedEl).borderRadius) || 8;
            tgtR = Math.min(tgtH / 2, Math.max(6, rad + 2));
          }
        }
      } else {
        snappedEl = null;
        if (mode === "snap") mode = "dot";
        tgtW = 14;
        tgtH = 14;
        tgtR = 999;
      }

      const lerp = mode === "snap" ? 0.34 : 0.42;
      curX += (tgtX - curX) * lerp;
      curY += (tgtY - curY) * lerp;
      curW += (tgtW - curW) * lerp;
      curH += (tgtH - curH) * lerp;
      curR += (tgtR - curR) * lerp;

      const pressScale = pressed ? (mode === "snap" ? 0.96 : 0.8) : 1;
      el.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      el.style.width = `${curW.toFixed(1)}px`;
      el.style.height = `${curH.toFixed(1)}px`;
      el.style.borderRadius = `${curR.toFixed(1)}px`;
      el.style.borderColor = activeAura.primary;
      el.style.opacity = visible ? "1" : "0";
      el.dataset.mode = mode;

      if (ctx) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.angle += p.spin * dt;
          drawParticle(p, 1 - p.life / p.maxLife);
        }
      }

      const moving =
        particles.length > 0 ||
        Math.abs(tgtX - curX) > 0.25 ||
        Math.abs(tgtY - curY) > 0.25 ||
        Math.abs(tgtW - curW) > 0.35 ||
        Math.abs(tgtH - curH) > 0.35;

      if (moving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const ensureTick = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(tick);
    };

    const resolveHoverTarget = (target: HTMLElement | null) => {
      if (target?.closest("input[type='text'], input[type='search'], input[type='email'], input[type='password'], input[type='url'], input[type='number'], textarea, [contenteditable='true']")) {
        mode = "text";
        snappedEl = null;
        ensureTick();
        return;
      }
      const btn = target?.closest<HTMLElement>("button:not(:disabled), [role='tab'], [role='switch'], .nav-digest-bell, a[class*='btn'], a[class*='cta']");
      if (btn) {
        const rect = btn.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.width <= 260 && rect.height <= 64) {
          mode = "snap";
          snappedEl = btn;
          ensureTick();
          return;
        }
      }
      mode = "dot";
      snappedEl = null;
      ensureTick();
    };

    const syncUnderMouse = () => {
      if (!visible || mouseX < 0 || mouseY < 0) return;
      const under = document.elementFromPoint(mouseX, mouseY) as HTMLElement | null;
      resolveHoverTarget(under);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        curX = mouseX;
        curY = mouseY;
      }
      visible = true;

      const now = performance.now();
      const cadence = activeAura.cursorEffect === "lightning" || activeAura.cursorEffect === "helix" ? 34 : 52;
      if (now - lastSpawn > cadence) {
        spawnBurst(mouseX, mouseY, activeAura.cursorEffect === "wisp" || activeAura.cursorEffect === "helix" ? 2 : 1);
        lastSpawn = now;
      }

      resolveHoverTarget(e.target as HTMLElement | null);
    };

    let clickResyncTimer: number | null = null;
    const onDown = () => {
      pressed = true;
      if (visible) {
        spawnBurst(mouseX, mouseY, activeAura.cursorEffect === "helix" ? 10 : activeAura.cursorEffect === "dust" ? 4 : 6);
      }
      ensureTick();
    };
    const onUp = () => {
      pressed = false;
      window.requestAnimationFrame(syncUnderMouse);
      if (clickResyncTimer) window.clearTimeout(clickResyncTimer);
      clickResyncTimer = window.setTimeout(syncUnderMouse, 120);
      ensureTick();
    };
    const onScroll = () => {
      if (!visible) return;
      if (mode === "snap") {
        window.requestAnimationFrame(syncUnderMouse);
      }
    };
    const onLeave = () => {
      visible = false;
      snappedEl = null;
      mode = "dot";
      ensureTick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.body.classList.remove("has-macos-dot");
      window.removeEventListener(AURA_CHANGE_EVENT, onAuraChange);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("mouseleave", onLeave);
      if (clickResyncTimer) window.clearTimeout(clickResyncTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={pointerRef}
      aria-hidden="true"
      data-mode="dot"
      className="macos-dot-cursor fixed top-0 left-0 z-[2147483647] pointer-events-none opacity-0"
    />
  );
};

export default KunaiCursor;
