import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";

export type SeasonMode = "auto" | "off" | "spring" | "summer" | "autumn" | "winter";
export type ResolvedSeason = "spring" | "summer" | "autumn" | "winter";

export interface SeasonMeta {
  id: ResolvedSeason;
  name: string;
  jp: string;
  kanji: string;
  motif: string;
  sprite: JapaneseSpriteName;
  accent: string;
  tint: string;
}

export const SEASONS: Record<ResolvedSeason, SeasonMeta> = {
  spring: {
    id: "spring",
    name: "Spring",
    jp: "Haru",
    kanji: "春",
    motif: "Sakura",
    sprite: "sakura",
    accent: "#f9a8d4",
    tint: "rgba(249, 168, 212, 0.08)",
  },
  summer: {
    id: "summer",
    name: "Summer",
    jp: "Natsu",
    kanji: "夏",
    motif: "Hanabi",
    sprite: "hanabi",
    accent: "#38bdf8",
    tint: "rgba(56, 189, 248, 0.08)",
  },
  autumn: {
    id: "autumn",
    name: "Autumn",
    jp: "Aki",
    kanji: "秋",
    motif: "Momiji",
    sprite: "momiji",
    accent: "#fb923c",
    tint: "rgba(234, 88, 12, 0.08)",
  },
  winter: {
    id: "winter",
    name: "Winter",
    jp: "Fuyu",
    kanji: "冬",
    motif: "Yuki",
    sprite: "yuki",
    accent: "#bae6fd",
    tint: "rgba(186, 230, 253, 0.07)",
  },
};

export const SEASON_MODE_STORAGE_KEY = "anime_helix_season_mode";
export const SEASON_CHANGE_EVENT = "helix:season-change";

export const detectCurrentSeason = (date = new Date()): ResolvedSeason => {
  const month = date.getMonth(); // 0-11
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
};

export const resolveSeason = (mode: SeasonMode): ResolvedSeason =>
  mode === "auto" || mode === "off" ? detectCurrentSeason() : mode;

export const readSeasonMode = (): SeasonMode => {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = localStorage.getItem(SEASON_MODE_STORAGE_KEY);
    if (raw === "spring" || raw === "summer" || raw === "autumn" || raw === "winter" || raw === "auto" || raw === "off") {
      return raw;
    }
  } catch {
    // Fallback to auto
  }
  return "auto";
};

export const applySeasonAttribute = (mode: SeasonMode) => {
  if (typeof document === "undefined") return;
  const resolved = resolveSeason(mode);
  document.documentElement.dataset.season = resolved;
  if (resolved === "winter") {
    document.documentElement.classList.add("is-winter-season");
  } else {
    document.documentElement.classList.remove("is-winter-season");
  }
};

export const setSeasonMode = (mode: SeasonMode) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SEASON_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore
  }
  applySeasonAttribute(mode);
  window.dispatchEvent(new CustomEvent<SeasonMode>(SEASON_CHANGE_EVENT, { detail: mode }));
};

export interface SeasonSettings {
  speed: number;  // 0.4 - 2.0
  amount: number; // 0.25 - 1.8
}

export const SEASON_SETTINGS_KEY = "anime_helix_season_settings";
export const SEASON_SETTINGS_EVENT = "helix:season-settings";

export const readSeasonSettings = (): SeasonSettings => {
  if (typeof window === "undefined") return { speed: 1, amount: 1 };
  try {
    const raw = JSON.parse(localStorage.getItem(SEASON_SETTINGS_KEY) || "null");
    const speed = Number(raw?.speed);
    const amount = Number(raw?.amount);
    return {
      speed: Number.isFinite(speed) ? Math.min(2, Math.max(0.4, speed)) : 1,
      amount: Number.isFinite(amount) ? Math.min(1.8, Math.max(0.25, amount)) : 1,
    };
  } catch {
    return { speed: 1, amount: 1 };
  }
};

export const saveSeasonSettings = (next: Partial<SeasonSettings>): SeasonSettings => {
  const current = readSeasonSettings();
  const merged: SeasonSettings = {
    speed: next.speed !== undefined ? Math.min(2, Math.max(0.4, next.speed)) : current.speed,
    amount: next.amount !== undefined ? Math.min(1.8, Math.max(0.25, next.amount)) : current.amount,
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SEASON_SETTINGS_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<SeasonSettings>(SEASON_SETTINGS_EVENT, { detail: merged }));
  }
  return merged;
};
