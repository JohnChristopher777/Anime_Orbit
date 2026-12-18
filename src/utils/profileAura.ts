import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";

export type ProfileAuraId =
  | "none"
  | "ember"
  | "kitsune"
  | "sakura_aura"
  | "blazing"
  | "solar"
  | "inferno"
  | "supernova";

export interface ProfileAura {
  id: ProfileAuraId;
  name: string;
  kanji: string;
  minHours: number;
  primary: string;
  secondary: string;
  glow: string;
  sprite: JapaneseSpriteName;
  description: string;
}

export const PROFILE_AURAS: ProfileAura[] = [
  {
    id: "none",
    name: "Minimal",
    kanji: "無",
    minHours: 0,
    primary: "#ffd700",
    secondary: "#52525b",
    glow: "rgba(255, 215, 0, 0.22)",
    sprite: "lantern",
    description: "Clean single ring frame",
  },
  {
    id: "ember",
    name: "Spark Ember",
    kanji: "火花",
    minHours: 0,
    primary: "#f97316",
    secondary: "#fbbf24",
    glow: "rgba(249, 115, 22, 0.45)",
    sprite: "flame",
    description: "Warm flickering hearth sparks",
  },
  {
    id: "kitsune",
    name: "Kitsune Fire",
    kanji: "狐火",
    minHours: 12,
    primary: "#fb923c",
    secondary: "#f43f5e",
    glow: "rgba(251, 146, 60, 0.55)",
    sprite: "flame",
    description: "Twin dancing foxfire wisps",
  },
  {
    id: "sakura_aura",
    name: "Sakura Drift",
    kanji: "桜吹雪",
    minHours: 60,
    primary: "#f9a8d4",
    secondary: "#fb7185",
    glow: "rgba(249, 168, 212, 0.5)",
    sprite: "sakura",
    description: "Rotating spring petal halo",
  },
  {
    id: "blazing",
    name: "Shonen Flame",
    kanji: "炎気",
    minHours: 180,
    primary: "#ef4444",
    secondary: "#ffd700",
    glow: "rgba(239, 68, 68, 0.6)",
    sprite: "ramen",
    description: "Roaring crimson-gold battle aura",
  },
  {
    id: "solar",
    name: "Amaterasu",
    kanji: "天照",
    minHours: 480,
    primary: "#ffd700",
    secondary: "#fff7cc",
    glow: "rgba(255, 215, 0, 0.68)",
    sprite: "torii",
    description: "Radiant golden solar corona",
  },
  {
    id: "inferno",
    name: "Guren Inferno",
    kanji: "紅蓮",
    minHours: 1200,
    primary: "#e11d48",
    secondary: "#f59e0b",
    glow: "rgba(225, 29, 72, 0.68)",
    sprite: "flame",
    description: "Double-ring crimson dragonfire",
  },
  {
    id: "supernova",
    name: "Densetsu",
    kanji: "伝説",
    minHours: 2400,
    primary: "#fde047",
    secondary: "#ef4444",
    glow: "rgba(253, 224, 71, 0.78)",
    sprite: "hanabi",
    description: "Grand festival hanabi aura",
  },
];

export const AURA_STORAGE_KEY = "anime_helix_equipped_aura";
export const AURA_CHANGE_EVENT = "helix:aura-change";

export const getAuraById = (id?: string | null): ProfileAura =>
  PROFILE_AURAS.find((a) => a.id === id) || PROFILE_AURAS[1]; // Default Spark Ember

export const readSavedAura = (): ProfileAuraId => {
  if (typeof window === "undefined") return "ember";
  try {
    const val = localStorage.getItem(AURA_STORAGE_KEY);
    if (val && PROFILE_AURAS.some((a) => a.id === val)) {
      return val as ProfileAuraId;
    }
  } catch {
    // Fallback
  }
  return "ember";
};

export const saveLocalAura = (id: ProfileAuraId) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AURA_STORAGE_KEY, id);
  } catch {
    // Ignore
  }
  window.dispatchEvent(new CustomEvent<ProfileAuraId>(AURA_CHANGE_EVENT, { detail: id }));
};
