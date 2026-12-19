export type DisplayMode = "night";

export const DISPLAY_MODE_STORAGE_KEY = "anime_helix_display_mode";
export const DISPLAY_MODE_EVENT = "helix:display-mode-change";

export const readDisplayMode = (): DisplayMode => "night";

export const applyDisplayMode = (_mode?: string, _persist = false) => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.displayMode = "night";
  try {
    localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, "night");
  } catch {
    // Ignore storage errors
  }
};
