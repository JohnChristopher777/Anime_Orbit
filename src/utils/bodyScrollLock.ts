let activeLocks = 0;
let bodyOverflow = "";
let bodyPaddingRight = "";
let rootOverflow = "";

/**
 * Locks document scrolling without letting nested dialogs restore each
 * other's styles. The returned function is idempotent and must be called by
 * the owner when its dialog closes.
 */
export const acquireBodyScrollLock = () => {
  if (typeof document === "undefined") return () => undefined;

  if (activeLocks === 0) {
    const body = document.body;
    const root = document.documentElement;
    bodyOverflow = body.style.overflow;
    bodyPaddingRight = body.style.paddingRight;
    rootOverflow = root.style.overflow;

    const scrollbarGap = Math.max(0, window.innerWidth - root.clientWidth);
    const currentPadding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    if (scrollbarGap > 0) body.style.paddingRight = `${currentPadding + scrollbarGap}px`;
    body.style.overflow = "hidden";
    root.style.overflow = "hidden";
  }

  activeLocks += 1;
  let released = false;
  return () => {
    if (released || typeof document === "undefined") return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks > 0) return;

    document.body.style.overflow = bodyOverflow;
    document.body.style.paddingRight = bodyPaddingRight;
    document.documentElement.style.overflow = rootOverflow;
  };
};
