import { ANIME_HELIX_RANKS, hoursToApproxEpisodes } from "../data/ranks";
import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";
import type { RankIconId } from "../Components/ui/RankIcons";

export interface WatchRankTier {
  id: RankIconId;
  name: string;
  kanji: string;
  romaji: string;
  minHours: number;
  approxEpisodes: number;
  accent: string;
  secondary: string;
  glow: string;
  sprite: JapaneseSpriteName;
  tagline: string;
  isSecretApex?: boolean;
}

/**
 * Derived directly from ANIME_HELIX_RANKS so Ranks and Auras always stay in lockstep.
 */
export const WATCH_RANK_TIERS: WatchRankTier[] = ANIME_HELIX_RANKS.map((tier) => ({
  id: tier.id,
  name: tier.rank,
  kanji: tier.kanji,
  romaji: tier.romaji,
  minHours: tier.minHours,
  approxEpisodes: tier.approxEpisodes,
  accent: tier.primary,
  secondary: tier.secondary,
  glow: tier.glow,
  sprite: tier.sprite,
  tagline: tier.tagline,
  isSecretApex: tier.isSecretApex,
}));

export interface WatchRankProgress {
  hours: number;
  approxEpisodes: number;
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
  const root = document.documentElement.style;
  root.setProperty("--helix-active-accent", color);
  root.setProperty("--aura-primary", color);
  root.setProperty("--helix-aura-accent", color);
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
    approxEpisodes: hoursToApproxEpisodes(hours),
    days,
    current,
    next,
    progressPercent,
    unlocked,
    hoursToNext,
  };
};
