import { ANIME_HELIX_RANKS, type HelixAuraEffect, type HelixRankTier } from "../data/ranks";
import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";
import type { RankIconId } from "../Components/ui/RankIcons";

export type ProfileAuraId =
  | "sumi"
  | "ember"
  | "sakura"
  | "kitsune"
  | "thunderclap"
  | "shonen"
  | "amaterasu"
  | "helix-overdrive";

// Accept legacy saved IDs seamlessly when reading from localStorage or Firestore
const LEGACY_AURA_MAP: Record<string, ProfileAuraId> = {
  none: "sumi",
  sakura_aura: "sakura",
  raijin: "thunderclap",
  blazing: "shonen",
  inferno: "shonen",
  solar: "amaterasu",
  supernova: "helix-overdrive",
};

export interface ProfileAura {
  id: ProfileAuraId;
  rankId: RankIconId;
  tier: number;
  name: string;
  kanji: string;
  minHours: number;
  primary: string;
  secondary: string;
  glow: string;
  sprite: JapaneseSpriteName;
  cursorEffect: HelixAuraEffect;
  description: string;
  isSecretApex?: boolean;
}

export const PROFILE_AURAS: ProfileAura[] = ANIME_HELIX_RANKS.map((tier: HelixRankTier, index) => ({
  id: tier.auraId as ProfileAuraId,
  rankId: tier.id,
  tier: index + 1,
  name: tier.auraName,
  kanji: tier.kanji,
  minHours: tier.minHours,
  primary: tier.primary,
  secondary: tier.secondary,
  glow: tier.glow,
  sprite: tier.sprite,
  cursorEffect: tier.cursorEffect,
  description: tier.auraDescription,
  isSecretApex: tier.isSecretApex,
}));

export const AURA_STORAGE_KEY = "anime_helix_equipped_aura";
export const AURA_CHANGE_EVENT = "helix:aura-change";

export const normalizeAuraId = (id?: string | null): ProfileAuraId => {
  if (!id) return "sumi";
  if (PROFILE_AURAS.some((a) => a.id === id)) return id as ProfileAuraId;
  return LEGACY_AURA_MAP[id] || "sumi";
};

export const getAuraById = (id?: string | null): ProfileAura => {
  const normalized = normalizeAuraId(id);
  return PROFILE_AURAS.find((a) => a.id === normalized) || PROFILE_AURAS[0];
};

export const readSavedAura = (): ProfileAuraId => {
  if (typeof window === "undefined") return "sumi";
  try {
    return normalizeAuraId(localStorage.getItem(AURA_STORAGE_KEY));
  } catch {
    return "sumi";
  }
};

export const applyAuraAccent = (id: ProfileAuraId | string) => {
  if (typeof document === "undefined") return;
  const aura = getAuraById(id);
  const root = document.documentElement;
  root.dataset.aura = aura.id;
  // Isolate aura colors strictly to avatar halo, aura badges, and cursor sparks
  // so global app accent (#ffd700) and semantic series status colors remain intact.
  root.style.setProperty("--aura-primary", aura.primary);
  root.style.setProperty("--aura-secondary", aura.secondary);
  root.style.setProperty("--aura-glow", aura.glow);
  root.style.setProperty("--helix-aura-accent", aura.primary);
  root.style.setProperty("--helix-aura-secondary", aura.secondary);
  root.style.setProperty("--helix-aura-glow", aura.glow);
};

export const saveLocalAura = (id: ProfileAuraId | string) => {
  const normalized = normalizeAuraId(id);
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AURA_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors
  }
  applyAuraAccent(normalized);
  window.dispatchEvent(new CustomEvent<ProfileAuraId>(AURA_CHANGE_EVENT, { detail: normalized }));
};
