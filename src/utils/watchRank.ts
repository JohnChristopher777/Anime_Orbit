import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";

export interface WatchRankTier {
  id: string;
  name: string;
  kanji: string;
  romaji: string;
  minHours: number;
  accent: string;
  glow: string;
  sprite: JapaneseSpriteName;
  tagline: string;
}

/**
 * Community-inspired anime watch-time ranks (grounded in AniList/MAL hour-day tiers)
 * paired with traditional Japanese aesthetic colors (zero purple/blue slop).
 */
export const WATCH_RANK_TIERS: WatchRankTier[] = [
  {
    id: "shinjin",
    name: "Newcomer",
    kanji: "新人",
    romaji: "Shinjin",
    minHours: 0,
    accent: "#94a3b8",
    glow: "rgba(148, 163, 184, 0.25)",
    sprite: "lantern",
    tagline: "First lantern lit on the trail",
  },
  {
    id: "tabibito",
    name: "Wanderer",
    kanji: "旅人",
    romaji: "Tabibito",
    minHours: 12,
    accent: "#f9a8d4",
    glow: "rgba(249, 168, 212, 0.28)",
    sprite: "sakura",
    tagline: "First sakura season completed",
  },
  {
    id: "monka",
    name: "Disciple",
    kanji: "門下",
    romaji: "Monka",
    minHours: 60,
    accent: "#34d399",
    glow: "rgba(52, 211, 153, 0.28)",
    sprite: "fan",
    tagline: "Consistent seasonal viewer",
  },
  {
    id: "ronin",
    name: "Ronin",
    kanji: "浪人",
    romaji: "Rōnin",
    minHours: 180,
    accent: "#fb923c",
    glow: "rgba(251, 146, 60, 0.3)",
    sprite: "ramen",
    tagline: "Deep cuts and late-night ramen arcs",
  },
  {
    id: "shogun",
    name: "Shogun",
    kanji: "将軍",
    romaji: "Shōgun",
    minHours: 480,
    accent: "#ffd700",
    glow: "rgba(255, 215, 0, 0.34)",
    sprite: "torii",
    tagline: "20+ days commanding the backlog",
  },
  {
    id: "sennin",
    name: "Sage",
    kanji: "仙人",
    romaji: "Sennin",
    minHours: 1200,
    accent: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.34)",
    sprite: "flame",
    tagline: "50+ days forged in peak sakuga",
  },
  {
    id: "densetsu",
    name: "Legend",
    kanji: "伝説",
    romaji: "Densetsu",
    minHours: 2400,
    accent: "#fde047",
    glow: "rgba(253, 224, 71, 0.38)",
    sprite: "hanabi",
    tagline: "100+ days — living encyclopedia",
  },
];

export interface WatchRankProgress {
  hours: number;
  days: number;
  current: WatchRankTier;
  next: WatchRankTier | null;
  progressPercent: number;
  unlocked: WatchRankTier[];
  hoursToNext: number;
}

export const ACCENT_STORAGE_KEY = "anime_helix_rank_accent";

export const applyHelixAccent = (color: string, persist = true) => {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty("--helix-active-accent", color);
  if (persist) {
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, color);
    } catch {
      // Ignore storage quota errors
    }
  }
};

export const loadSavedHelixAccent = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(ACCENT_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const calculateWatchHours = (items: any[]): number => {
  const minutes = (Array.isArray(items) ? items : []).reduce((sum, item) => {
    if (item?.mediaType === "MANGA" || item?.type === "Manga") return sum;
    const format = String(item?.type || item?.format || "TV")
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, "_");
    const completed = ["completed", "watched"].includes(
      String(item?.status || "").toLowerCase(),
    );
    const total = Math.max(0, Number(item?.episodes || item?.total || 0));
    const logged = Math.max(0, Number(item?.progress || 0));
    const units = Math.floor(completed ? Math.max(logged, total || 1) : logged);
    if (!units) return sum;
    const parsedDuration = Number(
      String(item?.duration ?? "").match(/[\d.]+/)?.[0] || 0,
    );
    const fallback = format === "MOVIE" ? 100 : format === "MUSIC" ? 4 : 24;
    return sum + units * (parsedDuration || fallback);
  }, 0);
  return Math.round((minutes / 60) * 100) / 100;
};

export const getWatchRankProgress = (watchHoursInput: number): WatchRankProgress => {
  const hours = Math.max(0, Number.isFinite(watchHoursInput) ? watchHoursInput : 0);
  const days = Math.round((hours / 24) * 10) / 10;

  let currentIndex = 0;
  for (let i = 0; i < WATCH_RANK_TIERS.length; i += 1) {
    if (hours >= WATCH_RANK_TIERS[i].minHours) {
      currentIndex = i;
    }
  }

  const current = WATCH_RANK_TIERS[currentIndex];
  const next = WATCH_RANK_TIERS[currentIndex + 1] || null;
  const unlocked = WATCH_RANK_TIERS.slice(0, currentIndex + 1);
  const span = next ? next.minHours - current.minHours : 1;
  const progressPercent = next
    ? Math.min(100, Math.max(0, ((hours - current.minHours) / span) * 100))
    : 100;
  const hoursToNext = next ? Math.max(0, Math.round((next.minHours - hours) * 10) / 10) : 0;

  return {
    hours,
    days,
    current,
    next,
    progressPercent,
    unlocked,
    hoursToNext,
  };
};
