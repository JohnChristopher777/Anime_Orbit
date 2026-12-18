import { useEffect, useState } from "react";

const STORAGE_KEY = "anime_helix_cached_art_v1";
const ART_EVENT = "helix:cached-art-updated";
const MAX_ITEMS = 24;

let memoryArt: string[] = [];
let initialized = false;
let emitTimer: number | null = null;

const isValidArtUrl = (url?: string | null): url is string => {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith("https://")) return false;
  // Filter out placeholder/fallback/tiny local icons
  if (/noimage|placeholder|avatar|banner-preset|data:/i.test(trimmed)) return false;
  return /anilist\.co|myanimelist|kitsu\.io|mangadex|img\.anili|s4\.anilist/i.test(trimmed);
};

const hydrate = () => {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryArt = parsed.filter(isValidArtUrl).slice(0, MAX_ITEMS);
      }
    }
  } catch {
    // Ignore storage quota or parse issues
  }

  // Also harvest cached artwork from existing user lists on first paint (zero network calls)
  try {
    ["anime_orbit_watchlist", "anime_orbit_favourites", "anime_orbit_manga_watchlist"].forEach(
      (key) => {
        const raw = window.localStorage.getItem(key);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return;
        parsed.forEach((entry: any) => {
          const candidate =
            entry?.bannerImage ||
            entry?.images?.jpg?.large_image_url ||
            entry?.image_url ||
            entry?.image;
          if (isValidArtUrl(candidate) && !memoryArt.includes(candidate)) {
            memoryArt.push(candidate);
          }
        });
      },
    );
    memoryArt = memoryArt.slice(0, MAX_ITEMS);
  } catch {
    // Gracefully skip unreadable caches
  }
};

export const getCachedArtUrls = (): string[] => {
  hydrate();
  return [...memoryArt];
};

export const registerCachedArt = (url?: string | null) => {
  if (typeof window === "undefined" || !isValidArtUrl(url)) return;
  hydrate();
  if (memoryArt[0] === url) return;
  const deduped = [url, ...memoryArt.filter((entry) => entry !== url)].slice(0, MAX_ITEMS);
  const changed =
    deduped.length !== memoryArt.length ||
    deduped.some((entry, idx) => entry !== memoryArt[idx]);
  if (!changed) return;

  memoryArt = deduped;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(memoryArt));
  } catch {
    // Ignore sessionStorage quota issues
  }

  if (emitTimer !== null) return;
  emitTimer = window.setTimeout(() => {
    emitTimer = null;
    window.dispatchEvent(new CustomEvent<string[]>(ART_EVENT, { detail: [...memoryArt] }));
  }, 600);
};

export const useCachedArtUrls = (limit = 6): string[] => {
  const [urls, setUrls] = useState<string[]>(() => getCachedArtUrls().slice(0, limit));

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) {
        setUrls(detail.slice(0, limit));
      } else {
        setUrls(getCachedArtUrls().slice(0, limit));
      }
    };
    setUrls(getCachedArtUrls().slice(0, limit));
    window.addEventListener(ART_EVENT, sync);
    return () => window.removeEventListener(ART_EVENT, sync);
  }, [limit]);

  return urls;
};
