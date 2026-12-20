export type PerformanceSetting = "auto" | "low" | "full";
export type ResolvedPerformanceMode = "low" | "full";

const PERF_STORAGE_KEY = "animehelix.performanceMode";
export const PERF_MODE_EVENT = "helix:perf-mode-change";

export const detectLowTierDevice = (): boolean => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  if (window.matchMedia?.("(max-width: 767px)").matches) return true;
  if (window.matchMedia?.("(pointer: coarse)").matches) return true;
  const cores = typeof navigator !== "undefined" ? Number(navigator.hardwareConcurrency || 8) : 8;
  const mem = typeof navigator !== "undefined" ? Number((navigator as any).deviceMemory || 8) : 8;
  return cores <= 4 || mem <= 4;
};

export const readPerformanceSetting = (): PerformanceSetting => {
  try {
    const raw = localStorage.getItem(PERF_STORAGE_KEY);
    if (raw === "low" || raw === "full" || raw === "auto") return raw;
  } catch {
    // ignore storage failures
  }
  return "auto";
};

export const resolvePerformanceMode = (setting: PerformanceSetting = readPerformanceSetting()): ResolvedPerformanceMode => {
  if (setting === "low" || setting === "full") return setting;
  return detectLowTierDevice() ? "low" : "full";
};

export const applyPerformanceMode = (setting: PerformanceSetting = readPerformanceSetting()): ResolvedPerformanceMode => {
  const resolved = resolvePerformanceMode(setting);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.perfMode = resolved;
    document.documentElement.dataset.perfSetting = setting;
  }
  return resolved;
};

export const savePerformanceSetting = (next: PerformanceSetting): ResolvedPerformanceMode => {
  try {
    localStorage.setItem(PERF_STORAGE_KEY, next);
  } catch {
    // ignore
  }
  const resolved = applyPerformanceMode(next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<{ setting: PerformanceSetting; resolved: ResolvedPerformanceMode }>(
        PERF_MODE_EVENT,
        { detail: { setting: next, resolved } },
      ),
    );
  }
  return resolved;
};
