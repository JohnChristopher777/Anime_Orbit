export type DisplayMode = "night" | "classical";

export const DISPLAY_MODE_STORAGE_KEY = "anime_helix_display_mode";
export const DISPLAY_MODE_EVENT = "helix:display-mode-change";

export const readDisplayMode = (): DisplayMode => {
  if (typeof window === "undefined") return "night";
  try {
    const saved = localStorage.getItem(DISPLAY_MODE_STORAGE_KEY);
    if (saved === "classical" || saved === "night") return saved;
  } catch {
    // Fallback to night
  }
  return "night";
};

export const applyDisplayMode = (mode: DisplayMode, persist = true) => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.displayMode = mode;
  if (persist) {
    try {
      localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore
    }
    window.dispatchEvent(new CustomEvent<DisplayMode>(DISPLAY_MODE_EVENT, { detail: mode }));
  }
};
