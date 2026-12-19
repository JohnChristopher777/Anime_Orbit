import type { JapaneseSpriteName } from "../Components/ui/JapaneseSprite";
import type { RankIconId } from "../Components/ui/RankIcons";

export type HelixAuraEffect =
  | "dust"
  | "ember"
  | "petal"
  | "wisp"
  | "lightning"
  | "magma"
  | "starlight"
  | "helix";

export interface HelixRankTier {
  id: RankIconId;
  rank: string;
  kanji: string;
  romaji: string;
  minHours: number;
  approxEpisodes: number;
  auraId: string;
  auraName: string;
  primary: string;
  secondary: string;
  glow: string;
  sprite: JapaneseSpriteName;
  cursorEffect: HelixAuraEffect;
  tagline: string;
  auraDescription: string;
  isSecretApex?: boolean;
}

/**
 * Single source of truth for AnimeHelix Rank & Aura progression.
 * Drives profile scroll seals, WatchRankBadge, AuraEquipPicker, Nav quick-picker,
 * CSS accent tokens (--helix-active-accent / --aura-primary), and KunaiCursor sparks.
 */
export const ANIME_HELIX_RANKS: HelixRankTier[] = [
  {
    id: "newcomer",
    rank: "Newcomer",
    kanji: "初心",
    romaji: "Shoshin",
    minHours: 0,
    approxEpisodes: 0,
    auraId: "sumi",
    auraName: "Sumi Ring",
    primary: "#E2E8F0",
    secondary: "#64748B",
    glow: "rgba(226, 232, 240, 0.3)",
    sprite: "fan",
    cursorEffect: "dust",
    tagline: "Single unawakened ink strand",
    auraDescription: "Single ink ring & subtle dust motes",
  },
  {
    id: "wanderer",
    rank: "Wanderer",
    kanji: "旅人",
    romaji: "Tabibito",
    minHours: 12,
    approxEpisodes: 30,
    auraId: "ember",
    auraName: "Hearth Ember",
    primary: "#FB923C",
    secondary: "#EA580C",
    glow: "rgba(251, 146, 60, 0.4)",
    sprite: "lantern",
    cursorEffect: "ember",
    tagline: "1–2 seasons completed on the trail",
    auraDescription: "Breathing amber halo & rising sparks",
  },
  {
    id: "disciple",
    rank: "Disciple",
    kanji: "弟子",
    romaji: "Deshi",
    minHours: 60,
    approxEpisodes: 150,
    auraId: "sakura",
    auraName: "Sakura Drift",
    primary: "#F472B6",
    secondary: "#FBCFE8",
    glow: "rgba(244, 114, 182, 0.4)",
    sprite: "sakura",
    cursorEffect: "petal",
    tagline: "Consistent seasonal viewer",
    auraDescription: "Rotating petal ring & drifting blossoms",
  },
  {
    id: "ronin",
    rank: "Ronin",
    kanji: "浪人",
    romaji: "Rōnin",
    minHours: 180,
    approxEpisodes: 450,
    auraId: "kitsune",
    auraName: "Kitsune Fire",
    primary: "#38BDF8",
    secondary: "#818CF8",
    glow: "rgba(56, 189, 248, 0.45)",
    sprite: "yuki",
    cursorEffect: "wisp",
    tagline: "Twin wisps preview the double helix",
    auraDescription: "Orbiting cyan-indigo helix wisps",
  },
  {
    id: "shogun",
    rank: "Shogun",
    kanji: "将軍",
    romaji: "Shōgun",
    minHours: 480,
    approxEpisodes: 1200,
    auraId: "thunderclap",
    auraName: "Thunderclap",
    primary: "#FACC15",
    secondary: "#22D3EE",
    glow: "rgba(250, 204, 21, 0.45)",
    sprite: "daruma",
    cursorEffect: "lightning",
    tagline: "Commanding a veteran backlog",
    auraDescription: "Electric arc ring & lightning bolts",
  },
  {
    id: "sage",
    rank: "Sage",
    kanji: "仙人",
    romaji: "Sennin",
    minHours: 1200,
    approxEpisodes: 3000,
    auraId: "shonen",
    auraName: "Shonen Flame",
    primary: "#EF4444",
    secondary: "#F59E0B",
    glow: "rgba(239, 68, 68, 0.5)",
    sprite: "flame",
    cursorEffect: "magma",
    tagline: "Forged across 3,000+ episodes",
    auraDescription: "Upward crimson-gold battle embers",
  },
  {
    id: "legend",
    rank: "Legend",
    kanji: "伝説",
    romaji: "Densetsu",
    minHours: 2000,
    approxEpisodes: 5000,
    auraId: "amaterasu",
    auraName: "Amaterasu",
    primary: "#FDE047",
    secondary: "#18181B",
    glow: "rgba(253, 224, 71, 0.55)",
    sprite: "torii",
    cursorEffect: "starlight",
    tagline: "Solar eclipse veteran status",
    auraDescription: "Radiant gold corona & eclipse flares",
  },
  {
    id: "apex",
    rank: "Helix Sovereign",
    kanji: "螺旋王",
    romaji: "Rasen-Ō",
    minHours: 2400,
    approxEpisodes: 6000,
    auraId: "helix-overdrive",
    auraName: "Helix Overdrive",
    primary: "#DC2626",
    secondary: "#A855F7",
    glow: "rgba(220, 38, 38, 0.6)",
    sprite: "hanabi",
    cursorEffect: "helix",
    tagline: "Both strands fused — Apex tier",
    auraDescription: "Counter-rotating crimson & violet double helix",
    isSecretApex: true,
  },
];

export const hoursToApproxEpisodes = (hours: number): number =>
  Math.max(0, Math.round((hours * 60) / 24));
