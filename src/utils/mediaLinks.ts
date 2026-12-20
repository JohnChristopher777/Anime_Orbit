/**
 * Safe inline media URL extraction (GIFs & images) for comments/discussions.
 * Automatically unwraps Google Images links (google.com/imgres?imgurl=...)
 * and stores only lightweight URL strings in Firestore (zero Storage quota cost).
 */

const URL_REGEX = /https:\/\/[^\s<>"'()]+/gi;
const IMAGE_EXT_REGEX = /\.(?:gif|webp|png|jpe?g|avif|bmp|svg)(?:[?#][^\s]*)?$/i;
const IMAGE_FORMAT_QUERY_REGEX = /[?&](?:format|fm|ext)=(?:gif|webp|png|jpe?g|avif)/i;
const ALLOWED_MEDIA_HOST_SUFFIXES = [
  "giphy.com",
  "media.tenor.com",
  "c.tenor.com",
  "tenor.com",
  "i.imgur.com",
  "imgur.com",
  "pbs.twimg.com",
  "twimg.com",
  "s4.anilist.co",
  "anilist.co",
  "media.kitsu.app",
  "cdn.myanimelist.net",
  "encrypted-tbn0.gstatic.com",
  "encrypted-tbn1.gstatic.com",
  "encrypted-tbn2.gstatic.com",
  "encrypted-tbn3.gstatic.com",
  "googleusercontent.com",
  "gstatic.com",
  "static.wikia.nocookie.net",
  "wikia.nocookie.net",
  "i.redd.it",
  "preview.redd.it",
  "media.discordapp.net",
  "cdn.discordapp.com",
  "i.pinimg.com",
  "uploads.mangadex.org",
  "mangadex.org",
  "i.ytimg.com",
  "upload.wikimedia.org",
  "wallhaven.cc",
  "bp.blogspot.com",
];

/**
 * If the user pastes a Google Images redirect URL (google.com/imgres?imgurl=...),
 * extracts the direct target image URL cleanly.
 */
export const unwrapImageRedirectUrl = (rawUrl: string): string => {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host.includes("google.") && (parsed.pathname === "/imgres" || parsed.pathname === "/url")) {
      const imgUrl = parsed.searchParams.get("imgurl") || parsed.searchParams.get("url");
      if (imgUrl && imgUrl.startsWith("https://")) {
        return imgUrl;
      }
    }
    return parsed.href;
  } catch {
    return rawUrl.trim();
  }
};

export const isSafeInlineMediaUrl = (rawUrl: string): boolean => {
  if (!rawUrl) return false;
  try {
    const unwrapped = unwrapImageRedirectUrl(rawUrl);
    const parsed = new URL(unwrapped);
    if (parsed.protocol !== "https:") return false;
    if (IMAGE_EXT_REGEX.test(parsed.pathname + parsed.search)) return true;
    if (IMAGE_FORMAT_QUERY_REGEX.test(parsed.search)) return true;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_MEDIA_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
};

export const extractInlineMediaUrls = (text: string, maxItems = 4): string[] => {
  if (!text || typeof text !== "string") return [];
  const matches = text.match(URL_REGEX) || [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of matches) {
    const cleaned = unwrapImageRedirectUrl(raw.replace(/[.,;!?]+$/, ""));
    if (!seen.has(cleaned) && isSafeInlineMediaUrl(cleaned)) {
      seen.add(cleaned);
      valid.push(cleaned);
      if (valid.length >= maxItems) break;
    }
  }
  return valid;
};

/**
 * Strips safe image/GIF URLs that are already rendered inline as media previews
 * while preserving user line breaks and multi-paragraph comment formatting.
 */
export const stripInlineMediaUrls = (text: string): string => {
  if (!text || typeof text !== "string") return "";
  const stripped = text.replace(URL_REGEX, (raw) => {
    const cleaned = unwrapImageRedirectUrl(raw.replace(/[.,;!?]+$/, ""));
    return isSafeInlineMediaUrl(cleaned) ? "" : raw;
  });
  return stripped
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && idx < arr.length - 1 && arr[idx - 1].length > 0))
    .join("\n")
    .trim();
};

export const isMovieFormat = (typeOrFormat?: string | null): boolean =>
  /movie|film/i.test(String(typeOrFormat || ""));

export const formatSeriesUnitCount = (
  count?: number | null,
  typeOrFormat?: string | null,
  mediaKind: "anime" | "manga" = "anime",
): string => {
  if (mediaKind === "anime" && isMovieFormat(typeOrFormat)) {
    return "Movie";
  }
  const n = Number(count || 0);
  if (mediaKind === "manga") {
    if (!n) return "Chapters pending";
    return `${n} ${n === 1 ? "chapter" : "chapters"}`;
  }
  if (!n) return "Episodes pending";
  if (n === 1 && isMovieFormat(typeOrFormat)) return "Movie";
  return `${n} ${n === 1 ? "episode" : "episodes"}`;
};

export type DiscussionScope = "overall" | "season" | "episode" | "chapter" | "movie";

export const DISCUSSION_SCOPE_LABELS: Record<DiscussionScope, string> = {
  overall: "Overall",
  season: "Season",
  episode: "Episode",
  chapter: "Chapter",
  movie: "Movie",
};

export const formatCommentScopeLabel = (comment: {
  scope?: string;
  scopeNumber?: number | string | null;
  mediaType?: string;
  animeType?: string;
}): string => {
  const scope = String(comment.scope || "").toLowerCase();
  const num = comment.scopeNumber;
  if (scope === "movie" || isMovieFormat(comment.animeType)) return "Movie";
  if (scope === "episode" && num) return `Ep ${num}`;
  if (scope === "chapter" && num) return `Ch ${num}`;
  if (scope === "season" && num) return `Season ${num}`;
  if (scope === "season") return "Season";
  if (scope === "episode") return "Episode";
  if (scope === "chapter") return "Chapter";
  return "Overall";
};
