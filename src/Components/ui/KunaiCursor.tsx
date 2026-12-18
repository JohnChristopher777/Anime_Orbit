import React, { useEffect, useRef } from "react";

/**
 * Pure neutral macOS / iPadOS-style adaptive dot cursor (NO color, NO glow, NO blur).
 * Always rendered at maximum z-index so it stays visible above every modal and lightbox.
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

    const DEFAULT_SIZE = 14;
    let curX = -100;
    let curY = -100;
    let curW = DEFAULT_SIZE;
    let curH = DEFAULT_SIZE;
    let curR = 999;

    let tgtX = -100;
    let tgtY = -100;
    let tgtW = DEFAULT_SIZE;
    let tgtH = DEFAULT_SIZE;
    let tgtR = 999;

    let mouseX = -100;
    let mouseY = -100;
    let snappedEl: HTMLElement | null = null;
    let mode: "dot" | "snap" | "text" = "dot";
    let pressed = false;
    let visible = false;
    let rafId: number | null = null;

    document.body.classList.add("has-macos-dot");

    const computeTargets = () => {
      if (!visible) return;
      if (mode === "text") {
        tgtX = mouseX;
        tgtY = mouseY;
        tgtW = 2;
        tgtH = 20;
        tgtR = 99;
      } else if (mode === "snap" && snappedEl && document.contains(snappedEl)) {
        const rect = snappedEl.getBoundingClientRect();
        tgtX = rect.left + rect.width / 2;
        tgtY = rect.top + rect.height / 2;
        tgtW = Math.min(300, rect.width + 6);
        tgtH = Math.min(68, rect.height + 6);
        const computedRadius = parseFloat(window.getComputedStyle(snappedEl).borderRadius) || 12;
        tgtR = Math.min(tgtH / 2, Math.max(8, computedRadius + 2));
      } else {
        tgtX = mouseX;
        tgtY = mouseY;
        tgtW = DEFAULT_SIZE;
        tgtH = DEFAULT_SIZE;
        tgtR = 999;
      }
    };

    const tick = () => {
      computeTargets();
      const lerp = mode === "snap" ? 0.36 : 0.45;
      curX += (tgtX - curX) * lerp;
      curY += (tgtY - curY) * lerp;
      curW += (tgtW - curW) * lerp;
      curH += (tgtH - curH) * lerp;
      curR += (tgtR - curR) * lerp;

      const pressScale = pressed ? (mode === "snap" ? 0.96 : 0.78) : 1;
      el.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      el.style.width = `${curW.toFixed(1)}px`;
      el.style.height = `${curH.toFixed(1)}px`;
      el.style.borderRadius = `${curR.toFixed(1)}px`;
      el.style.opacity = visible ? "1" : "0";
      el.dataset.mode = mode;

      const moving =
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

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        curX = mouseX;
        curY = mouseY;
      }
      visible = true;

      const target = e.target as HTMLElement | null;
      const textField = target?.closest<HTMLElement>(
        "input[type='text'], input[type='search'], input[type='email'], input[type='password'], input[type='url'], input[type='number'], textarea, [contenteditable='true']",
      );
      if (textField) {
        mode = "text";
        snappedEl = null;
        ensureTick();
        return;
      }

      const candidate = target?.closest<HTMLElement>(
        "button:not(:disabled), [role='tab'], [role='switch'], a[class*='btn'], a[class*='cta'], .helix-link",
      );
      if (candidate) {
        const rect = candidate.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.width <= 280 && rect.height <= 60) {
          mode = "snap";
          snappedEl = candidate;
          ensureTick();
          return;
        }
      }

      mode = "dot";
      snappedEl = null;
      ensureTick();
    };

    const onScroll = () => {
      if (mode === "snap") ensureTick();
    };
    const onDown = () => {
      pressed = true;
      ensureTick();
    };
    const onUp = () => {
      pressed = false;
      ensureTick();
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
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.body.classList.remove("has-macos-dot");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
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
