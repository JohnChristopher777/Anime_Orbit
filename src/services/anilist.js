import { serverApiUrl } from "./serverApi";

const ANILIST_API_URL = import.meta.env.VITE_ANILIST_API_URL || "https://graphql.anilist.co";
const KITSU_API_URL = "https://kitsu.io/api/edge";
const JIKAN_API_URL = "https://api.jikan.moe/v4";
const QUERY_CACHE_MS = 5 * 60 * 1000;
const queryCache = new Map();
const kitsuCache = new Map();
const jikanCache = new Map();
const mangaMetadataCache = new Map();
const MATURE_CONTENT_KEY = "anime_orbit_allow_mature";

export function getMatureContentPreference() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(MATURE_CONTENT_KEY) === "true";
}

export function setMatureContentPreference(allowed) {
  if (typeof window === "undefined") return;
  const next = Boolean(allowed);
  const previous = window.localStorage.getItem(MATURE_CONTENT_KEY);
  window.localStorage.setItem(MATURE_CONTENT_KEY, String(next));
  if (previous === String(next) || (previous === null && !next)) return;
  queryCache.clear();
  window.dispatchEvent(new CustomEvent("orbit_mature_content_changed", { detail: { allowed: next } }));
}

// AniList treats a nullable isAdult filter as unfiltered. False therefore keeps
// normal discovery safe by default, while null explicitly honours an adult
// user's saved opt-in across every shared catalogue/search request.
const matureQueryValue = () => getMatureContentPreference() ? null : false;

async function queryKitsu(path) {
  const now = Date.now();
  const cached = kitsuCache.get(path);
  if (cached && cached.expiresAt > now) return cached.promise;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  const request = fetch(`${KITSU_API_URL}${path}`, {
    signal: controller.signal,
    headers: { Accept: "application/vnd.api+json" },
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Kitsu API Error: ${response.status}`);
    return response.json();
  }).catch((error) => {
    kitsuCache.delete(path);
    throw error;
  }).finally(() => clearTimeout(timeout));

  kitsuCache.set(path, { expiresAt: now + QUERY_CACHE_MS, promise: request });
  return request;
}

async function queryJikan(path) {
  const now = Date.now();
  const cached = jikanCache.get(path);
  if (cached && cached.expiresAt > now) return cached.promise;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  const request = fetch(`${JIKAN_API_URL}${path}`, {
    signal: controller.signal,
    headers: { Accept: "application/json" },
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Jikan API Error: ${response.status}`);
    return response.json();
  }).catch((error) => {
    jikanCache.delete(path);
    throw error;
  }).finally(() => clearTimeout(timeout));

  jikanCache.set(path, { expiresAt: now + QUERY_CACHE_MS, promise: request });
  return request;
}

async function queryMangaMetadata(malId, title, offset = 0, limit = 50) {
  const key = `${malId || ""}:${normaliseTitle(title)}:${offset}:${limit}`;
  const now = Date.now();
  const cached = mangaMetadataCache.get(key);
  if (cached && cached.expiresAt > now) return cached.promise;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  const params = new URLSearchParams();
  if (malId) params.set("malId", String(malId));
  if (title) params.set("title", title);
  params.set("offset", String(Math.max(0, offset)));
  params.set("limit", String(Math.min(50, Math.max(1, limit))));
  const request = fetch(serverApiUrl("manga-metadata", params), {
    signal: controller.signal,
    headers: { Accept: "application/json" },
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Manga metadata endpoint error: ${response.status}`);
    return response.json();
  }).catch((error) => {
    mangaMetadataCache.delete(key);
    throw error;
  }).finally(() => clearTimeout(timeout));
  mangaMetadataCache.set(key, { expiresAt: now + QUERY_CACHE_MS, promise: request });
  return request;
}

async function getMangaDexMetadata(malId, title, offset, limit) {
  if (!malId && !title) return { chapterCount: 0, chapters: [] };
  const metadata = await queryMangaMetadata(malId, title, offset, limit);
  return {
    chapterCount: positiveNumber(metadata?.chapterCount),
    chapters: Array.isArray(metadata?.chapters) ? metadata.chapters : [],
  };
}

async function queryKitsuGuideRange(resourceType, mediaId, childType, offset, limit) {
  const data = [];
  let meta = {};
  let remaining = limit;
  let nextOffset = offset;

  // Kitsu rejects relationship requests above 20 even though the surrounding
  // interface uses 50-item ranges. Fetch small accepted chunks and merge them.
  while (remaining > 0) {
    const chunkSize = Math.min(20, remaining);
    const response = await queryKitsu(`/${resourceType}/${mediaId}/${childType}?page[limit]=${chunkSize}&page[offset]=${nextOffset}`);
    if (!Object.keys(meta).length) meta = response?.meta || {};
    data.push(...(response?.data || []));
    if ((response?.data || []).length < chunkSize) break;
    remaining -= chunkSize;
    nextOffset += chunkSize;
  }
  return { data, meta };
}

async function getJikanEpisodeRange(malId, offset, limit) {
  if (!positiveNumber(malId)) return [];
  // Jikan exposes 100 episode records per page. Translate our 50-item UI ranges
  // to the corresponding API page, then keep only the requested numbers.
  const apiPage = Math.floor(offset / 100) + 1;
  const response = await queryJikan(`/anime/${malId}/episodes?page=${apiPage}`);
  const first = offset + 1;
  const last = offset + limit;
  return (response?.data || []).map((episode) => {
    const number = positiveNumber(episode.mal_id);
    const title = episode.title || episode.title_romanji || episode.title_japanese || "";
    return {
      mal_id: number,
      number,
      title: title || `Episode ${number}`,
      summary: "",
      thumbnail: "",
      aired: episode.aired || null,
      filler: Boolean(episode.filler),
      recap: Boolean(episode.recap),
      forumUrl: episode.forum_url || "",
      metadataAvailable: Boolean(title || episode.aired),
    };
  }).filter((episode) => episode.number >= first && episode.number <= last);
}

function positiveNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function normaliseTitle(value = "") {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function resolveKitsuMedia(mediaType, malId, title, knownKitsuId) {
  const resourceType = mediaType === "MANGA" ? "manga" : "anime";
  if (knownKitsuId) {
    const response = await queryKitsu(`/${resourceType}/${knownKitsuId}`);
    return response?.data || null;
  }

  if (malId) {
    try {
      const externalSite = `myanimelist/${resourceType}`;
      const response = await queryKitsu(`/mappings?filter[externalSite]=${encodeURIComponent(externalSite)}&filter[externalId]=${encodeURIComponent(malId)}&include=item`);
      const included = response?.included?.find((item) => item.type === resourceType);
      const relatedId = response?.data?.[0]?.relationships?.item?.data?.id;
      if (included) return included;
      if (relatedId) {
        const related = await queryKitsu(`/${resourceType}/${relatedId}`);
        if (related?.data) return related.data;
      }
    } catch {
      // Some older records have no usable external mapping; exact-title search is the fallback.
    }
  }

  if (!title) return null;
  const response = await queryKitsu(`/${resourceType}?filter[text]=${encodeURIComponent(title)}&page[limit]=5`);
  const candidates = response?.data || [];
  const wanted = normaliseTitle(title);
  return candidates.find((entry) => {
    const attributes = entry.attributes || {};
    return [attributes.canonicalTitle, attributes.titles?.en, attributes.titles?.en_jp]
      .filter(Boolean)
      .some((candidate) => normaliseTitle(candidate) === wanted);
  }) || candidates[0] || null;
}

export async function getMediaGuidePage({ mediaType = "ANIME", malId, title, kitsuId, page = 1, perPage = 24, fallbackCount = 0 }) {
  const normalizedType = mediaType === "MANGA" ? "MANGA" : "ANIME";
  const resourceType = normalizedType === "MANGA" ? "manga" : "anime";
  const childType = normalizedType === "MANGA" ? "chapters" : "episodes";
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(perPage) || 24));
  const offset = (safePage - 1) * safeLimit;
  let jikanItems = [];
  let mangaDexCount = 0;
  let mangaDexItems = [];

  // Resolve the secondary catalogue and Kitsu identity together. Previously
  // these requests were serial, which made opening one guide entry needlessly slow.
  const secondaryRequest = normalizedType === "ANIME"
    ? (malId ? getJikanEpisodeRange(malId, offset, safeLimit).catch(() => []) : Promise.resolve([]))
    : getMangaDexMetadata(malId, title, offset, safeLimit)
        .catch(() => ({ chapterCount: 0, chapters: [] }));
  const [media, secondary] = await Promise.all([
    resolveKitsuMedia(normalizedType, malId, title, kitsuId).catch(() => null),
    secondaryRequest,
  ]);
  if (normalizedType === "ANIME") {
    jikanItems = secondary;
  } else {
    mangaDexCount = secondary.chapterCount;
    mangaDexItems = secondary.chapters;
  }

  try {
    if (!media?.id) return { kitsuId: null, totalCount: positiveNumber(fallbackCount) || mangaDexCount, items: normalizedType === "MANGA" ? mangaDexItems : jikanItems, trailerId: null };

    let guide = { data: [], meta: {} };
    try {
      guide = await queryKitsuGuideRange(resourceType, media.id, childType, offset, safeLimit);
    } catch {
    }
    const attributeCount = normalizedType === "MANGA"
      ? positiveNumber(media.attributes?.chapterCount)
      : positiveNumber(media.attributes?.episodeCount);
    // AniList remains authoritative when it publishes a total (including the
    // current episode inferred from nextAiringEpisode). Kitsu relationship
    // counts can include unaired/stub records, so they are only a fallback.
    const authoritativeCount = positiveNumber(fallbackCount);
    const totalCount = normalizedType === "MANGA"
      ? authoritativeCount || mangaDexCount || attributeCount
      : authoritativeCount || Math.max(positiveNumber(guide?.meta?.count), attributeCount);
    const kitsuItems = (guide?.data || []).map((entry) => {
      const attributes = entry.attributes || {};
      const number = positiveNumber(attributes.number);
      const publishedTitle = attributes.canonicalTitle || attributes.titles?.en || attributes.titles?.en_us || attributes.titles?.en_jp || "";
      const thumbnail = attributes.thumbnail?.original || attributes.thumbnail?.large || "";
      return {
        mal_id: number || entry.id,
        number,
        title: publishedTitle || `${normalizedType === "MANGA" ? "Chapter" : "Episode"} ${number || entry.id}`,
        summary: attributes.synopsis || "",
        thumbnail,
        aired: attributes.airdate || attributes.published || null,
        length: positiveNumber(attributes.length),
        metadataAvailable: Boolean(publishedTitle || attributes.synopsis || thumbnail || attributes.airdate || attributes.published),
      };
    }).filter((item) => item.number > 0);

    const secondaryItems = normalizedType === "MANGA" ? mangaDexItems : jikanItems;
    const itemsByNumber = new Map(secondaryItems.map((item) => [item.number, item]));
    kitsuItems.forEach((item) => {
      const secondary = itemsByNumber.get(item.number) || {};
      itemsByNumber.set(item.number, {
        ...secondary,
        ...item,
        title: item.metadataAvailable && !/^(Episode|Chapter) \d+$/i.test(item.title) ? item.title : secondary.title || item.title,
        summary: item.summary || secondary.summary || "",
        thumbnail: item.thumbnail || secondary.thumbnail || "",
        aired: item.aired || secondary.aired || null,
        metadataAvailable: Boolean(item.metadataAvailable || secondary.metadataAvailable),
      });
    });
    const items = [...itemsByNumber.values()].sort((a, b) => a.number - b.number);

    return {
      kitsuId: media.id,
      totalCount,
      items,
      trailerId: normalizedType === "ANIME" ? media.attributes?.youtubeVideoId || null : null,
    };
  } catch {
    return { kitsuId: kitsuId || null, totalCount: positiveNumber(fallbackCount) || mangaDexCount, items: normalizedType === "MANGA" ? mangaDexItems : jikanItems, trailerId: null };
  }
}

async function queryAniList(query, variables = {}) {
  const cacheKey = JSON.stringify([query, variables]);
  const now = Date.now();
  const cached = queryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.promise;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const request = fetch(ANILIST_API_URL, {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  }).then(async (response) => {
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AniList GraphQL Error: ${response.status} - ${errorText}`);
    }

    const json = await response.json();
    if (json.errors) {
      throw new Error(`AniList GraphQL Errors: ${JSON.stringify(json.errors)}`);
    }

    return json.data;
  }).catch((error) => {
    queryCache.delete(cacheKey);
    throw error;
  }).finally(() => clearTimeout(timeout));

  queryCache.set(cacheKey, { expiresAt: now + QUERY_CACHE_MS, promise: request });
  if (queryCache.size > 100) {
    for (const [key, value] of queryCache) {
      if (value.expiresAt <= now) queryCache.delete(key);
    }
  }

  return request;
}

// Helper: Strip HTML tags from description/synopsis
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "");
}

const mediaGuideEntryCache = new Map();

const aniListDate = (date) => {
  if (!date?.year) return null;
  return `${date.year}-${String(date.month || 1).padStart(2, "0")}-${String(date.day || 1).padStart(2, "0")}`;
};

// Focused lookup for a watchlist diary entry. It deliberately avoids the cast,
// staff, relations, trailer and streaming work needed by a full title page.
export async function getMediaGuideEntry({ mediaType = "ANIME", id, number = 1, isMovie = false, fallbackImage = "", fallbackTitle = "", fallbackTotal = 0, fallbackDuration = null }) {
  const normalizedType = mediaType === "MANGA" ? "MANGA" : "ANIME";
  const safeNumber = Math.max(1, Number(number) || 1);
  const cacheKey = `${normalizedType}:${id}:${safeNumber}:${isMovie ? "movie" : "entry"}`;
  const now = Date.now();
  const cached = mediaGuideEntryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.promise;

  const request = (async () => {
    const data = await queryAniList(`
      query ($id: Int, $type: MediaType) {
        Media(id: $id, type: $type) {
          id
          idMal
          title { english romaji userPreferred }
          description
          format
          episodes
          chapters
          duration
          startDate { year month day }
          coverImage { extraLarge large medium }
        }
      }
    `, { id: Number(id), type: normalizedType });
    const media = data?.Media;
    if (!media) throw new Error("Catalogue title not found");

    const seriesTitle = media.title?.english || media.title?.romaji || media.title?.userPreferred || fallbackTitle;
    const cover = media.coverImage?.extraLarge || media.coverImage?.large || media.coverImage?.medium || fallbackImage;
    if (isMovie) {
      return {
        kind: "movie",
        seriesTitle,
        fallbackImage: cover,
        entry: {
          number: 1,
          title: seriesTitle || fallbackTitle || "Movie",
          summary: stripHtml(media.description || "") || "No published synopsis is available for this movie.",
          thumbnail: cover,
          aired: aniListDate(media.startDate),
          length: positiveNumber(media.duration) || positiveNumber(String(fallbackDuration || "").match(/\d+/)?.[0]) || null,
          metadataAvailable: Boolean(media.description || cover),
        },
      };
    }

    const fallbackCount = positiveNumber(normalizedType === "MANGA" ? media.chapters : media.episodes)
      || positiveNumber(fallbackTotal);
    const perPage = 50;
    const guide = await getMediaGuidePage({
      mediaType: normalizedType,
      malId: media.idMal,
      title: seriesTitle,
      page: Math.floor((safeNumber - 1) / perPage) + 1,
      perPage,
      fallbackCount,
    });
    const item = guide.items.find((candidate) => Number(candidate.number || candidate.mal_id) === safeNumber);
    const kind = normalizedType === "MANGA" ? "chapter" : "episode";
    const label = kind === "chapter" ? "Chapter" : "Episode";
    return {
      kind,
      seriesTitle,
      fallbackImage: cover,
      entry: item ? {
        ...item,
        number: safeNumber,
        thumbnail: item.thumbnail || cover,
        externalUrl: item.url || null,
      } : {
        number: safeNumber,
        title: `${label} ${safeNumber}`,
        summary: `${label} details are not published in the connected catalogues.`,
        thumbnail: cover,
        metadataAvailable: false,
      },
    };
  })().catch((error) => {
    mediaGuideEntryCache.delete(cacheKey);
    throw error;
  });

  mediaGuideEntryCache.set(cacheKey, { expiresAt: now + QUERY_CACHE_MS, promise: request });
  return request;
}

// Helper: Map formats
function mapFormat(format) {
  if (!format) return "N/A";
  const formats = {
    TV: "TV",
    TV_SHORT: "TV Short",
    MOVIE: "Movie",
    SPECIAL: "Special",
    OVA: "OVA",
    ONA: "ONA",
    MUSIC: "Music"
  };
  return formats[format] || format;
}

function mapMangaFormat(format, countryOfOrigin) {
  if (format === "NOVEL") return "Light Novel";
  if (format === "ONE_SHOT") return "One-shot";
  if (countryOfOrigin === "KR") return "Manhwa";
  if (countryOfOrigin === "CN" || countryOfOrigin === "TW") return "Manhua";
  return format === "MANGA" ? "Manga" : mapFormat(format) || "Manga";
}

function mapMediaFormat(format, countryOfOrigin, mediaType) {
  return mediaType === "MANGA" ? mapMangaFormat(format, countryOfOrigin) : mapFormat(format);
}

// Helper: Map status
function mapStatus(status) {
  if (!status) return "N/A";
  const statuses = {
    FINISHED: "Finished Airing",
    RELEASING: "Currently Airing",
    NOT_YET_RELEASED: "Not yet aired",
    CANCELLED: "Cancelled",
    HIATUS: "On Hiatus"
  };
  return statuses[status] || status;
}

// Helper: Map source
function mapSource(source) {
  if (!source) return null;
  return source.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// Core media mapper from AniList to Jikan schema
function mapAniListAnimeToJikan(media) {
  if (!media) return {};

  const displayTitle = media.title.english || media.title.romaji || media.title.userPreferred || "Unknown Title";

  // Attempt to find rankings
  const rankObj = media.rankings?.find(r => r.allTime && r.type === "RATED");
  const popularityObj = media.rankings?.find(r => r.allTime && r.type === "POPULAR");

  const formattedDate = media.startDate && media.startDate.year
    ? `${media.startDate.year}-${media.startDate.month ? String(media.startDate.month).padStart(2, '0') : '01'}-${media.startDate.day ? String(media.startDate.day).padStart(2, '0') : '01'}`
    : "Not Available";

  const mainStudios = media.studios?.edges?.filter(e => e.isMain).map(e => ({ mal_id: e.node.id, name: e.node.name })) || [];
  const producerStudios = media.studios?.edges?.filter(e => !e.isMain).map(e => ({ mal_id: e.node.id, name: e.node.name })) || [];
  const allStudiosNodes = media.studios?.nodes?.map(s => ({ mal_id: s.id, name: s.name })) || [];

  // Ongoing series (e.g. One Piece, Detective Conan) have null/0 episodes in AniList - calculate from nextAiringEpisode or streamingEpisodes
  let resolvedEpisodes = media.episodes;
  if (!resolvedEpisodes || resolvedEpisodes === 0) {
    if (media.nextAiringEpisode?.episode) {
      resolvedEpisodes = media.nextAiringEpisode.episode - 1;
    } else if (media.streamingEpisodes?.length > 0) {
      resolvedEpisodes = media.streamingEpisodes.length;
    } else {
      resolvedEpisodes = null;
    }
  }

  const finalStudios = mainStudios.length > 0 ? mainStudios : (allStudiosNodes.slice(0, 2));
  const finalProducers = producerStudios.length > 0 ? producerStudios : (allStudiosNodes.slice(2));

  return {
    mal_id: media.id,
    malId: media.idMal || null,
    title: displayTitle,
    title_english: media.title.english || displayTitle,
    title_japanese: media.title.native || "",
    synopsis: stripHtml(media.description),
    banner_image: media.bannerImage || "",
    images: {
      jpg: {
        large_image_url: media.coverImage?.extraLarge || media.coverImage?.large || "",
        image_url: media.coverImage?.large || media.coverImage?.medium || "",
        small_image_url: media.coverImage?.medium || "",
        banner_image: media.bannerImage || "",
      }
    },
    score: media.averageScore ? (media.averageScore / 10).toFixed(1) : null,
    scored_by: media.popularity || 0,
    rank: rankObj ? rankObj.rank : null,
    popularity: popularityObj ? popularityObj.rank : null,
    type: mapFormat(media.format),
    episodes: resolvedEpisodes,
    isOngoing: media.status === "RELEASING",
    status: mapStatus(media.status),
    duration: media.duration ? `${media.duration} min` : null,
    genres: media.genres?.map((g, index) => ({ mal_id: index, name: g })) || [],
    studios: finalStudios,
    producers: finalProducers,
    source: mapSource(media.source),
    year: media.seasonYear || null,
    aired: {
      string: formattedDate,
    },
    rating: media.isAdult ? "Rx - Hentai" : "PG-13 - Teens 13 or older",
    isAdult: Boolean(media.isAdult),
    trailer: media.trailer && media.trailer.site === "youtube" ? {
      youtube_id: media.trailer.id,
      url: `https://www.youtube.com/watch?v=${media.trailer.id}`,
      embed_url: `https://www.youtube.com/embed/${media.trailer.id}`
    } : null
  };
}

// Characters mapping
function mapAniListCharactersToJikan(edges) {
  if (!edges) return [];
  return edges.map(edge => ({
    role: edge.role,
    character: {
      mal_id: edge.node.id,
      name: edge.node.name.full,
      images: {
        jpg: {
          image_url: edge.node.image?.large || edge.node.image?.medium || ""
        }
      }
    },
    voice_actors: edge.voiceActors?.map(va => ({
      person: {
        name: va.name.full,
        images: {
          jpg: {
            image_url: va.image?.large || va.image?.medium || ""
          }
        }
      },
      language: va.language || "Japanese"
    })) || []
  }));
}

// Staff mapping
function mapAniListStaffToJikan(edges) {
  if (!edges) return [];
  return edges.map(edge => ({
    person: {
      name: edge.node.name.full,
      images: {
        jpg: {
          image_url: edge.node.image?.large || edge.node.image?.medium || ""
        }
      }
    },
    positions: [edge.role || "Staff"]
  }));
}

// Priority mapping for relations
const RELATION_PRIORITY = {
  ADAPTATION: 1,
  SOURCE: 1,
  PREQUEL: 2,
  SEQUEL: 3,
  PARENT: 4,
  SIDE_STORY: 5,
  SUMMARY: 6,
  ALTERNATIVE: 7,
  SPIN_OFF: 8,
  OTHER: 9,
  CHARACTER: 10,
};

// Relations mapping with strict priority ordering (Source/Manga -> Prequel -> Sequel -> Movies/OVAs/Spin-offs)
function mapAniListRelationsToJikan(edges) {
  if (!edges) return [];

  // Sort edges by established priority
  const sortedEdges = [...edges].sort((a, b) => {
    const pA = RELATION_PRIORITY[a.relationType] || 99;
    const pB = RELATION_PRIORITY[b.relationType] || 99;
    return pA - pB;
  });

  const groups = {};
  sortedEdges.forEach(edge => {
    const relType = edge.relationType.replace(/_/g, " ").toLowerCase();
    const relationName = relType.replace(/\b\w/g, c => c.toUpperCase());
    
    if (!groups[relationName]) {
      groups[relationName] = [];
    }
    groups[relationName].push({
      mal_id: edge.node.id,
      name: edge.node.title.english || edge.node.title.romaji || edge.node.title.userPreferred || "Unknown Title",
      type: mapMediaFormat(edge.node.format, edge.node.countryOfOrigin, edge.node.type) || edge.node.type || "N/A",
      format: mapMediaFormat(edge.node.format, edge.node.countryOfOrigin, edge.node.type),
      status: mapStatus(edge.node.status),
      score: edge.node.averageScore ? (edge.node.averageScore / 10).toFixed(1) : null,
      image: edge.node.coverImage?.extraLarge || edge.node.coverImage?.large || edge.node.coverImage?.medium || ""
    });
  });
  
  return Object.keys(groups).map(rel => ({
    relation: rel,
    entry: groups[rel]
  }));
}

// Episodes mapping (Supports up to 1000+ episodes like One Piece, merging streaming links with full list)
function mapAniListEpisodesToJikan(streamingEpisodes, totalEpisodes) {
  const streamMap = new Map();
  if (streamingEpisodes && streamingEpisodes.length > 0) {
    streamingEpisodes.forEach((ep, idx) => {
      const match = ep.title.match(/(?:Episode|Ep)\s*(\d+)/i);
      const num = match ? parseInt(match[1]) : idx + 1;
      streamMap.set(num, ep);
    });
  }

  const count = Math.max(totalEpisodes || 0, streamingEpisodes?.length || 0);
  const finalEpisodes = [];

  // Generate episodes with rich stream data where available
  for (let i = 1; i <= count; i++) {
    const stream = streamMap.get(i);
    finalEpisodes.push({
      mal_id: i,
      title: stream?.title || `Episode ${i}`,
      thumbnail: stream?.thumbnail || "",
      url: stream?.url || "",
      site: stream?.site || "",
      aired: null,
      summary: stream?.title ? `${stream.title} - Official broadcast episode.` : "",
      metadataAvailable: Boolean(stream?.title || stream?.thumbnail || stream?.url),
    });
  }

  return finalEpisodes;
}

const streamUrlKey = (value = "") => {
  try {
    const parsed = new URL(value);
    return `${parsed.hostname}${parsed.pathname}`.toLowerCase().replace(/\/$/, "");
  } catch {
    return String(value).trim().toLowerCase();
  }
};

// Some provider feeds attach a prequel's streaming list to its sequel (for
// example, AniList currently returns 86 Part 1's Crunchyroll entries for Part
// 2). Compare stable provider URLs before trusting those titles and images.
async function reliableStreamingEpisodes(media) {
  const current = Array.isArray(media?.streamingEpisodes) ? media.streamingEpisodes : [];
  if (!current.length) return current;
  const prequelId = media?.relations?.edges?.find(
    (edge) => edge?.relationType === "PREQUEL" && edge?.node?.type === "ANIME",
  )?.node?.id;
  if (!prequelId) return current;

  try {
    const data = await queryAniList(`
      query PrequelStreams($id: Int) {
        Media(id: $id, type: ANIME) {
          streamingEpisodes { title thumbnail url site }
        }
      }
    `, { id: Number(prequelId) });
    const previous = Array.isArray(data?.Media?.streamingEpisodes)
      ? data.Media.streamingEpisodes
      : [];
    if (!previous.length) return current;

    const previousUrls = new Set(previous.map((episode) => streamUrlKey(episode?.url)).filter(Boolean));
    const currentUrls = current.map((episode) => streamUrlKey(episode?.url)).filter(Boolean);
    const overlap = currentUrls.filter((url) => previousUrls.has(url)).length;
    const duplicated = overlap >= 3 && overlap / Math.max(1, currentUrls.length) >= 0.6;
    return duplicated ? [] : current;
  } catch {
    return current;
  }
}

const ANIME_FIELDS = `
  id
  description
  bannerImage
  title {
    english
    romaji
    native
    userPreferred
  }
  coverImage {
    extraLarge
    large
    medium
  }
  averageScore
  isAdult
  popularity
  format
  episodes
  status
  duration
  genres
  seasonYear
  startDate {
    year
    month
    day
  }
  rankings {
    rank
    type
    allTime
  }
`;

export async function getPopularAnime(perPage = 24, page = 1) {
  const query = `
    query ($perPage: Int, $page: Int, $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage, page, isAdult: matureQueryValue() });
  return {
    media: (data.Page.media || []).map(mapAniListAnimeToJikan),
    pageInfo: data.Page.pageInfo
  };
}

export async function getTrendingAnime(perPage = 24, page = 1) {
  const query = `
    query ($perPage: Int, $page: Int, $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        media(type: ANIME, sort: TRENDING_DESC, status: RELEASING, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage, page, isAdult: matureQueryValue() });
  return {
    media: (data.Page.media || []).map(mapAniListAnimeToJikan),
    pageInfo: data.Page.pageInfo
  };
}

export async function getUpcomingAnime(perPage = 24, page = 1) {
  const query = `
    query ($perPage: Int, $page: Int, $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        media(type: ANIME, sort: POPULARITY_DESC, status: NOT_YET_RELEASED, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage, page, isAdult: matureQueryValue() });
  return {
    media: (data.Page.media || []).map(mapAniListAnimeToJikan),
    pageInfo: data.Page.pageInfo
  };
}

export async function getAiringAnime(perPage = 24, page = 1) {
  const query = `
    query ($perPage: Int, $page: Int, $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          perPage
          currentPage
          lastPage
          hasNextPage
        }
        media(type: ANIME, sort: POPULARITY_DESC, status: RELEASING, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage, page, isAdult: matureQueryValue() });
  return {
    media: (data.Page.media || []).map(mapAniListAnimeToJikan),
    pageInfo: data.Page.pageInfo
  };
}

export async function searchAnime(search, perPage = 25) {
  if (!search || !search.trim()) return [];
  const cleanSearch = search.trim();
  const query = `
    query ($search: String, $perPage: Int, $isAdult: Boolean) {
      Page(page: 1, perPage: $perPage) {
        media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  try {
    const data = await queryAniList(query, { search: cleanSearch, perPage, isAdult: matureQueryValue() });
    return (data.Page.media || []).map(mapAniListAnimeToJikan);
  } catch {
    try {
      const fallbackQuery = `
        query ($search: String, $perPage: Int, $isAdult: Boolean) {
          Page(page: 1, perPage: $perPage) {
            media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: $isAdult) {
              ${ANIME_FIELDS}
            }
          }
        }
      `;
      const fallbackData = await queryAniList(fallbackQuery, { search: cleanSearch, perPage, isAdult: matureQueryValue() });
      return (fallbackData.Page.media || []).map(mapAniListAnimeToJikan);
    } catch {
      return [];
    }
  }
}

export async function getMangaDetailsCombined(id, options = {}) {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: MANGA) {
        id
        idMal
        title {
          english
          romaji
          native
          userPreferred
        }
        description
        bannerImage
        coverImage {
          extraLarge
          large
          medium
        }
        averageScore
        popularity
        favourites
        updatedAt
        siteUrl
        format
        chapters
        volumes
        status
        genres
        seasonYear
        startDate {
          year
          month
          day
        }
        endDate {
          year
          month
          day
        }
        source
        countryOfOrigin
        rankings {
          rank
          type
          allTime
        }
        relations {
          edges {
            relationType
            node {
              id
              title {
                english
                romaji
              }
              type
              format
              countryOfOrigin
              coverImage {
                extraLarge
                large
                medium
              }
            }
          }
        }
        characters(sort: [ROLE, FAVOURITES_DESC], page: 1, perPage: 25) {
          edges {
            role
            node {
              id
              name {
                full
                native
              }
              image {
                large
              }
            }
          }
        }
        staff(page: 1, perPage: 25) {
          edges {
            role
            node {
              id
              name {
                full
                native
              }
              image {
                large
              }
            }
          }
        }
        externalLinks {
          id
          site
          url
          type
          color
          icon
          language
          notes
          isDisabled
        }
      }
    }
  `;
  try {
    const data = await queryAniList(query, { id: parseInt(id) });
    const m = data.Media;
    if (!m) return null;

    const mainAuthor = m.staff?.edges?.find(e => 
      e.role.toLowerCase().includes('story') || 
      e.role.toLowerCase().includes('original') ||
      e.role.toLowerCase().includes('art')
    )?.node?.name?.full || "the original creator";

    const title = m.title?.english || m.title?.romaji || m.title?.userPreferred || "Manga";
    const primaryResult = {
      mal_id: m.id,
      malId: m.idMal,
      kitsuId: null,
      title,
      title_english: m.title?.english,
      title_japanese: m.title?.native,
      synopsis: stripHtml(m.description || ""),
      background: `${mainAuthor} is credited on this manga, which began publishing in ${m.startDate?.year || "Japan"}. This is the original story used for its related anime adaptations.`,
      images: {
        jpg: {
          image_url: m.coverImage?.large,
          large_image_url: m.coverImage?.extraLarge || m.coverImage?.large
        }
      },
      bannerImage: m.bannerImage,
      score: m.averageScore ? (m.averageScore / 10).toFixed(1) : "N/A",
      popularity: m.popularity || 0,
      favourites: m.favourites || 0,
      updatedAt: m.updatedAt,
      siteUrl: m.siteUrl,
      chapters: positiveNumber(m.chapters) || null,
      chapterGuide: [],
      volumes: m.volumes || "Unknown",
      status: mapStatus(m.status),
      genres: m.genres || [],
      countryOfOrigin: m.countryOfOrigin || "JP",
      format: mapMangaFormat(m.format, m.countryOfOrigin),
      source: m.source || "ORIGINAL",
      startDate: m.startDate,
      endDate: m.endDate,
      characters: m.characters?.edges || [],
      staff: m.staff?.edges || [],
      relations: (m.relations?.edges || []).map((edge) => ({
        ...edge,
        node: edge.node ? {
          ...edge.node,
          format: mapMediaFormat(edge.node.format, edge.node.countryOfOrigin, edge.node.type),
        } : edge.node,
      })),
      externalLinks: m.externalLinks || []
    };

    // Paint the title, artwork and core publication data as soon as AniList
    // responds. Chapter catalogue enrichment is useful, but must not hold the
    // entire Manga page behind a loader.
    if (typeof options.onPrimary === "function") {
      try {
        options.onPrimary(primaryResult);
      } catch {
        // UI callbacks must not interrupt catalogue enrichment.
      }
    }

    const chapterGuide = await getMediaGuidePage({
      mediaType: "MANGA",
      malId: m.idMal,
      title,
      fallbackCount: m.chapters,
      page: 1,
      perPage: 10,
    });

    return {
      ...primaryResult,
      kitsuId: chapterGuide.kitsuId,
      chapters: chapterGuide.totalCount || positiveNumber(m.chapters) || null,
      chapterGuide: chapterGuide.items,
    };
  } catch {
    return null;
  }
}


export async function getAnimeDetailsCombined(id, options = {}) {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        id
        idMal
        title {
          english
          romaji
          native
          userPreferred
        }
        description
        bannerImage
        coverImage {
          extraLarge
          large
          medium
        }
        averageScore
        popularity
        format
        episodes
        status
        duration
        genres
        seasonYear
        startDate {
          year
          month
          day
        }
        source
        isAdult
        trailer {
          id
          site
        }
        externalLinks {
          id
          site
          url
          type
          color
          icon
          language
          notes
          isDisabled
        }
        nextAiringEpisode {
          episode
          timeUntilAiring
        }
        studios {
          edges {
            isMain
            node {
              id
              name
            }
          }
          nodes {
            id
            name
          }
        }
        streamingEpisodes {
          title
          thumbnail
          url
          site
        }
        rankings {
          rank
          type
          allTime
        }
        relations {
          edges {
            relationType
            node {
              id
              title {
                english
                romaji
              }
              type
              format
              countryOfOrigin
              coverImage {
                extraLarge
                large
                medium
              }
            }
          }
        }
        characters(sort: [ROLE, FAVOURITES_DESC], page: 1, perPage: 25) {
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
            voiceActors(language: JAPANESE) {
              id
              name {
                full
              }
              image {
                large
              }
              language
            }
          }
        }
        staff(page: 1, perPage: 25) {
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
          }
        }
      }
    }
  `;

  const data = await queryAniList(query, { id: parseInt(id) });
  const media = data.Media;

  if (!media) {
    throw new Error("No media found for the given ID");
  }

  const mappedAnime = {
    ...mapAniListAnimeToJikan(media),
    externalLinks: media.externalLinks || []
  };

  const primaryResult = {
    anime: mappedAnime,
    characters: mapAniListCharactersToJikan(media.characters?.edges),
    staff: mapAniListStaffToJikan(media.staff?.edges),
    relations: mapAniListRelationsToJikan(media.relations?.edges),
    episodes: mapAniListEpisodesToJikan([], mappedAnime.episodes),
  };
  // Let detail pages paint the title, artwork, synopsis, cast, and basic
  // episode list immediately. The slower cross-catalogue guide enrichment
  // continues below without keeping the whole screen behind a loader.
  if (typeof options.onPrimary === "function") {
    try {
      options.onPrimary(primaryResult);
    } catch {
      // Rendering callbacks must never interrupt catalogue enrichment.
    }
  }

  const [guide, streamingEpisodes] = await Promise.all([
    getMediaGuidePage({
      mediaType: "ANIME",
      malId: media.idMal,
      title: mappedAnime.title,
      fallbackCount: mappedAnime.episodes,
      page: 1,
      perPage: 50,
    }),
    reliableStreamingEpisodes(media),
  ]);
  mappedAnime.episodes = Math.max(positiveNumber(mappedAnime.episodes), guide.totalCount) || null;
  mappedAnime.kitsuId = guide.kitsuId;
  if (!mappedAnime.trailer && guide.trailerId) {
    mappedAnime.trailer = {
      youtube_id: guide.trailerId,
      url: `https://www.youtube.com/watch?v=${guide.trailerId}`,
      embed_url: `https://www.youtube.com/embed/${guide.trailerId}`,
    };
  }
  if (mappedAnime.trailer) {
    // AniList and Kitsu sometimes point at different official uploads. Keep
    // both so a region-restricted uploader does not leave the trailer section
    // unusable for an otherwise valid title.
    mappedAnime.trailer.youtube_ids = [
      mappedAnime.trailer.youtube_id,
      guide.trailerId,
    ].filter((trailerId, index, values) => trailerId && values.indexOf(trailerId) === index);
  }

  const episodeList = mapAniListEpisodesToJikan(streamingEpisodes, mappedAnime.episodes);
  guide.items.forEach((item) => {
    const index = item.number - 1;
    if (index < 0 || index >= episodeList.length) return;
    episodeList[index] = {
      ...episodeList[index],
      ...item,
      mal_id: item.number,
      title: item.title || episodeList[index].title,
      summary: item.summary || episodeList[index].summary,
      thumbnail: item.thumbnail || episodeList[index].thumbnail,
    };
  });

  return {
    anime: mappedAnime,
    characters: primaryResult.characters,
    staff: primaryResult.staff,
    relations: primaryResult.relations,
    episodes: episodeList
  };
}

export async function getAnimeCharacters(id, page = 1, perPage = 25) {
  const query = `
    query ($id: Int, $page: Int, $perPage: Int) {
      Media(id: $id, type: ANIME) {
        characters(sort: [ROLE, FAVOURITES_DESC], page: $page, perPage: $perPage) {
          pageInfo {
            hasNextPage
            currentPage
          }
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
            voiceActors(language: JAPANESE) {
              id
              name {
                full
              }
              image {
                large
              }
              language
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { id: parseInt(id), page, perPage });
  return {
    characters: mapAniListCharactersToJikan(data.Media?.characters?.edges),
    pageInfo: data.Media?.characters?.pageInfo
  };
}

export async function getAnimeStaff(id, page = 1, perPage = 25) {
  const query = `
    query ($id: Int, $page: Int, $perPage: Int) {
      Media(id: $id, type: ANIME) {
        staff(page: $page, perPage: $perPage) {
          pageInfo {
            hasNextPage
            currentPage
          }
          edges {
            role
            node {
              id
              name {
                full
              }
              image {
                large
              }
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { id: parseInt(id), page, perPage });
  return {
    staff: mapAniListStaffToJikan(data.Media?.staff?.edges),
    pageInfo: data.Media?.staff?.pageInfo
  };
}

export async function getTopAiringAnime(perPage = 5) {
  const query = `
    query ($perPage: Int, $isAdult: Boolean) {
      Page(page: 1, perPage: $perPage) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage, isAdult: matureQueryValue() });
  return (data.Page.media || []).map(mapAniListAnimeToJikan);
}

export async function getCharacterDetails(id) {
  const query = `
    query ($id: Int) {
      Character(id: $id) {
        id
        name {
          full
          native
        }
        image {
          large
        }
        media(type: ANIME, sort: POPULARITY_DESC, perPage: 10) {
          nodes {
            isAdult
            coverImage {
              extraLarge
              large
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { id: parseInt(id) });
  if (!getMatureContentPreference() && data.Character?.media?.nodes) {
    data.Character.media.nodes = data.Character.media.nodes.filter((media) => !media.isAdult);
  }
  return data.Character;
}

export async function searchCharacters(search, perPage = 3) {
  const cleanSearch = String(search || "").trim();
  if (!cleanSearch) return [];
  const query = `
    query ($search: String, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        characters(search: $search, sort: SEARCH_MATCH) {
          id
          name { full native alternative }
          image { large medium }
          media(type: ANIME, sort: POPULARITY_DESC, perPage: 5) {
            nodes { id isAdult title { english romaji } coverImage { large } }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { search: cleanSearch, perPage: Math.min(24, Math.max(1, Number(perPage) || 3)) });
  const characters = data.Page?.characters || [];
  if (!getMatureContentPreference()) {
    characters.forEach((character) => {
      if (character.media?.nodes) character.media.nodes = character.media.nodes.filter((media) => !media.isAdult);
    });
    return characters.filter((character) => character.media?.nodes?.length);
  }
  return characters;
}

export async function getPopularCharacters(perPage = 18) {
  const query = `
    query ($perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        characters(sort: FAVOURITES_DESC) {
          id
          name { full native alternative }
          image { large medium }
          favourites
          media(type: ANIME, sort: POPULARITY_DESC, perPage: 5) {
            nodes { id isAdult title { english romaji } coverImage { large } startDate { year } }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { perPage: Math.min(25, Math.max(1, Number(perPage) || 18)) });
  const characters = data.Page?.characters || [];
  if (!getMatureContentPreference()) {
    characters.forEach((character) => {
      character.media.nodes = (character.media?.nodes || []).filter((media) => !media.isAdult);
    });
    return characters.filter((character) => character.media?.nodes?.length);
  }
  return characters;
}

export async function searchVoiceActors(search, perPage = 12, language = "Japanese") {
  const cleanSearch = String(search || "").trim();
  if (!cleanSearch) return [];
  const query = `
    query ($search: String, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        staff(search: $search, sort: SEARCH_MATCH) {
          id
          name { full native alternative }
          image { large medium }
          languageV2
          primaryOccupations
          favourites
          characterMedia(page: 1, perPage: 8, sort: START_DATE_DESC) {
            edges {
              characterRole
              characters { id name { full } image { large medium } }
              node { id isAdult title { english romaji } startDate { year } coverImage { large } }
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { search: cleanSearch, perPage: Math.min(20, Math.max(1, Number(perPage) || 12)) });
  const requestedLanguage = String(language || "").toLowerCase();
  const staff = (data.Page?.staff || []).filter((person) =>
    !requestedLanguage || String(person.languageV2 || "").toLowerCase().includes(requestedLanguage),
  );
  staff.forEach((person) => {
    person.characterMedia.edges = (person.characterMedia?.edges || [])
      .filter((edge) => getMatureContentPreference() || !edge.node?.isAdult)
      .sort((left, right) => Number(right.node?.startDate?.year || 0) - Number(left.node?.startDate?.year || 0));
  });
  return staff.filter((person) => person.characterMedia?.edges?.length);
}

export async function getPopularVoiceActors(perPage = 12, language = "Japanese") {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        staff(sort: FAVOURITES_DESC) {
          id
          name { full native alternative }
          image { large medium }
          languageV2
          primaryOccupations
          favourites
          characterMedia(page: 1, perPage: 8, sort: START_DATE_DESC) {
            edges {
              characterRole
              characters { id name { full } image { large medium } }
              node { id isAdult title { english romaji } startDate { year } coverImage { large } }
            }
          }
        }
      }
    }
  `;
  const requestedLanguage = String(language || "").toLowerCase();
  const wanted = Math.min(20, Math.max(1, Number(perPage) || 12));
  const collected = [];
  const maxPages = requestedLanguage.includes("english") ? 6 : 2;
  for (let page = 1; page <= maxPages && collected.length < wanted; page += 1) {
    const data = await queryAniList(query, { page, perPage: 50 });
    const staff = (data.Page?.staff || []).filter((person) =>
      !requestedLanguage || String(person.languageV2 || "").toLowerCase().includes(requestedLanguage),
    );
    staff.forEach((person) => {
      person.characterMedia.edges = (person.characterMedia?.edges || [])
        .filter((edge) => getMatureContentPreference() || !edge.node?.isAdult)
        .sort((left, right) => Number(right.node?.startDate?.year || 0) - Number(left.node?.startDate?.year || 0));
    });
    collected.push(...staff.filter((person) => person.characterMedia?.edges?.length));
  }
  return collected.slice(0, wanted);
}

export async function getVoiceActorDetails(id, page = 1, perPage = 25) {
  const query = `
    query ($id: Int, $page: Int, $perPage: Int) {
      Staff(id: $id) {
        id
        name { full native alternative }
        image { large medium }
        description
        languageV2
        primaryOccupations
        gender
        age
        homeTown
        yearsActive
        favourites
        siteUrl
        characterMedia(page: $page, perPage: $perPage, sort: START_DATE_DESC) {
          pageInfo { hasNextPage currentPage }
          edges {
            characterRole
            roleNotes
            dubGroup
            characters { id name { full native } image { large medium } }
            node {
              id
              isAdult
              title { english romaji }
              startDate { year month day }
              popularity
              format
              coverImage { extraLarge large medium }
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { id: Number(id), page, perPage: Math.min(25, Math.max(1, Number(perPage) || 25)) });
  const staff = data.Staff;
  if (!staff) return null;
  staff.characterMedia.edges = (staff.characterMedia?.edges || [])
    .filter((edge) => getMatureContentPreference() || !edge.node?.isAdult)
    .sort((left, right) => Number(right.node?.startDate?.year || 0) - Number(left.node?.startDate?.year || 0));
  return staff;
}

export async function getCharacterVoiceRoles(id, perPage = 25, language = "JAPANESE") {
  const query = `
    query ($id: Int, $perPage: Int, $language: StaffLanguage) {
      Character(id: $id) {
        id
        name { full native }
        image { large medium }
        media(type: ANIME, sort: START_DATE_DESC, perPage: $perPage) {
          edges {
            node { id isAdult title { english romaji } startDate { year } coverImage { large medium } }
            voiceActorRoles(language: $language) {
              roleNotes
              dubGroup
              voiceActor { id name { full native } image { large medium } languageV2 }
            }
          }
        }
      }
    }
  `;
  const safeLanguage = String(language).toUpperCase() === "ENGLISH" ? "ENGLISH" : "JAPANESE";
  const data = await queryAniList(query, { id: Number(id), perPage: Math.min(25, Math.max(1, Number(perPage) || 25)), language: safeLanguage });
  const character = data.Character;
  if (!character) return null;
  character.media.edges = (character.media?.edges || [])
    .filter((edge) => getMatureContentPreference() || !edge.node?.isAdult)
    .sort((left, right) => Number(right.node?.startDate?.year || 0) - Number(left.node?.startDate?.year || 0));
  return character;
}

export async function getCharacterPictures(id) {
  const char = await getCharacterDetails(id);
  const pictures = [];
  if (char && char.image?.large) {
    pictures.push({
      jpg: {
        image_url: char.image.large
      }
    });
  }
  if (char && char.media?.nodes) {
    char.media.nodes.forEach(m => {
      if (m.coverImage?.extraLarge || m.coverImage?.large) {
        pictures.push({
          jpg: {
            image_url: m.coverImage.extraLarge || m.coverImage.large
          }
        });
      }
    });
  }
  return pictures;
}

export async function getAnimeListByIds(ids, options = {}) {
  if (!ids || ids.length === 0) return [];
  const includeAdult = Boolean(options.includeAdult);
  const query = `
    query ($ids: [Int]) {
      Page(page: 1, perPage: 50) {
        media(id_in: $ids, type: ANIME) {
          id
          title {
            english
            romaji
            userPreferred
          }
          coverImage {
            large
            medium
            extraLarge
          }
          averageScore
          isAdult
          episodes
          duration
          format
          genres
        }
      }
    }
  `;
  try {
    const data = await queryAniList(query, { ids });
    return (data.Page.media || [])
      .filter((media) => includeAdult || getMatureContentPreference() || !media.isAdult)
      .map(mapAniListAnimeToJikan);
  } catch {
    return [];
  }
}

export async function getSeasonalAnime(season, seasonYear, perPage = 10) {
  const query = `
    query SeasonalAnime($season: MediaSeason, $seasonYear: Int, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList(query, { season, seasonYear, perPage });
  return (data.Page?.media || []).map(mapAniListAnimeToJikan);
}

export async function getFranchiseGroups(ids) {
  const cleanIds = [...new Set((ids || []).map(Number).filter(Boolean))].slice(0, 25);
  if (!cleanIds.length) return [];
  const query = `
    query FranchiseRelations($ids: [Int]) {
      Page(page: 1, perPage: 25) {
        media(id_in: $ids, type: ANIME) {
          id
          title { english romaji userPreferred }
          coverImage { extraLarge large medium }
          averageScore
          popularity
          format
          episodes
          relations {
            edges {
              relationType(version: 2)
              node {
                id
                type
                title { english romaji userPreferred }
                coverImage { extraLarge large medium }
                averageScore
                popularity
                format
                episodes
              }
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList(query, { ids: cleanIds });
  const allowedRelations = new Set(["PREQUEL", "SEQUEL", "PARENT", "SIDE_STORY", "ALTERNATIVE"]);
  const nodes = new Map();
  const links = [];
  (data.Page?.media || []).forEach((media) => {
    nodes.set(media.id, media);
    (media.relations?.edges || []).forEach((edge) => {
      if (edge.node?.type === "ANIME" && allowedRelations.has(edge.relationType)) {
        nodes.set(edge.node.id, edge.node);
        links.push([media.id, edge.node.id]);
      }
    });
  });
  const parent = new Map([...nodes.keys()].map((id) => [id, id]));
  const find = (id) => parent.get(id) === id ? id : (parent.set(id, find(parent.get(id))), parent.get(id));
  links.forEach(([left, right]) => parent.set(find(right), find(left)));
  const groups = new Map();
  nodes.forEach((node, id) => {
    const root = find(id);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(node);
  });
  return [...groups.values()].map((members) => {
    const unique = [...new Map(members.map((member) => [member.id, member])).values()];
    const totalPopularity = unique.reduce((sum, member) => sum + Number(member.popularity || 0), 0);
    const weightedScore = totalPopularity
      ? unique.reduce((sum, member) => sum + Number(member.averageScore || 0) * Number(member.popularity || 0), 0) / totalPopularity
      : unique.reduce((sum, member) => sum + Number(member.averageScore || 0), 0) / Math.max(1, unique.length);
    const lead = [...unique].sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0))[0];
    return {
      mal_id: lead.id,
      title: lead.title?.english || lead.title?.romaji || lead.title?.userPreferred,
      images: { jpg: { large_image_url: lead.coverImage?.extraLarge || lead.coverImage?.large || lead.coverImage?.medium } },
      score: weightedScore ? (weightedScore / 10).toFixed(1) : null,
      popularity: totalPopularity,
      franchiseEntries: unique.length,
      memberIds: unique.map((member) => member.id),
    };
  }).sort((a, b) => b.popularity - a.popularity);
}

export async function getFranchiseDetails(id) {
  const rootId = Number(id);
  if (!rootId) return null;
  const allowedRelations = new Set(["PREQUEL", "SEQUEL", "PARENT", "SIDE_STORY", "ALTERNATIVE", "SOURCE", "ADAPTATION", "SPIN_OFF"]);
  const nodes = new Map();
  const edges = [];
  let frontier = [rootId];

  const query = `
    query FranchiseWalkthrough($ids: [Int]) {
      Page(page: 1, perPage: 50) {
        media(id_in: $ids) {
          id
          idMal
          type
          title { english romaji native userPreferred }
          description
          bannerImage
          coverImage { extraLarge large medium }
          averageScore
          popularity
          format
          countryOfOrigin
          status
          episodes
          nextAiringEpisode { episode }
          duration
          chapters
          volumes
          genres
          startDate { year month day }
          endDate { year month day }
          relations {
            edges {
              relationType(version: 2)
              node { id type }
            }
          }
        }
      }
    }
  `;

  const requested = new Set();
  const maxFranchiseNodes = 120;
  for (let depth = 0; depth < 4 && frontier.length && nodes.size < maxFranchiseNodes; depth += 1) {
    const level = [...new Set(frontier)]
      .filter((mediaId) => !requested.has(mediaId))
      .slice(0, maxFranchiseNodes - nodes.size);
    const next = new Set();
    for (let offset = 0; offset < level.length; offset += 50) {
      const ids = level.slice(offset, offset + 50);
      ids.forEach((mediaId) => requested.add(mediaId));
      const data = await queryAniList(query, { ids });
      (data.Page?.media || []).forEach((media) => {
        nodes.set(media.id, media);
        (media.relations?.edges || []).forEach((edge) => {
          if (!edge.node?.id || !allowedRelations.has(edge.relationType)) return;
          edges.push({ from: media.id, to: edge.node.id, relationType: edge.relationType });
          if (
            !nodes.has(edge.node.id) &&
            !requested.has(edge.node.id) &&
            nodes.size + next.size < maxFranchiseNodes
          ) next.add(edge.node.id);
        });
      });
    }
    frontier = [...next];
  }

  if (!nodes.size) return null;
  const dateNumber = (date) => date?.year ? Number(`${date.year}${String(date.month || 1).padStart(2, "0")}${String(date.day || 1).padStart(2, "0")}`) : Number.MAX_SAFE_INTEGER;
  const entries = [...nodes.values()].map((media) => {
    const currentlyReleasedEpisodes = media.nextAiringEpisode?.episode
      ? Math.max(0, Number(media.nextAiringEpisode.episode) - 1)
      : 0;
    const mediaStatus = media.type === "MANGA"
      ? ({
          FINISHED: "Finished Publishing",
          RELEASING: "Currently Publishing",
          NOT_YET_RELEASED: "Not yet published",
          CANCELLED: "Cancelled",
          HIATUS: "On Hiatus",
        }[media.status] || media.status || "N/A")
      : mapStatus(media.status);
    return {
      mal_id: media.id,
      externalMalId: media.idMal || null,
      mediaType: media.type,
      title: media.title?.english || media.title?.romaji || media.title?.userPreferred || "Untitled",
      title_japanese: media.title?.native || "",
      synopsis: stripHtml(media.description || ""),
      banner_image: media.bannerImage || "",
      image: media.coverImage?.extraLarge || media.coverImage?.large || media.coverImage?.medium || "",
      score: media.averageScore ? (media.averageScore / 10).toFixed(1) : null,
      popularity: Number(media.popularity || 0),
      countryOfOrigin: media.countryOfOrigin,
      rawFormat: media.format,
      format: mapMediaFormat(media.format, media.countryOfOrigin, media.type) || media.type,
      status: mediaStatus,
      isOngoing: media.status === "RELEASING",
      episodes: Number(media.episodes || currentlyReleasedEpisodes) || null,
      episodeCountIsCurrent: !media.episodes && currentlyReleasedEpisodes > 0,
      duration: media.duration || null,
      chapters: media.chapters || null,
      chapterCountIsCurrent: false,
      volumes: media.volumes || null,
      genres: media.genres || [],
      startDate: media.startDate,
      endDate: media.endDate,
    };
  }).sort((a, b) => dateNumber(a.startDate) - dateNumber(b.startDate));

  // AniList intentionally leaves the final chapter count blank while manga are
  // publishing. Resolve the currently available chapter number for the most
  // relevant ongoing entries instead of silently adding zero to the franchise.
  const unresolvedManga = entries
    .filter((entry) => entry.mediaType === "MANGA" && !entry.chapters && entry.isOngoing)
    .sort((left, right) => right.popularity - left.popularity)
    .slice(0, 12);
  await Promise.all(unresolvedManga.map(async (entry) => {
    try {
      const metadata = await getMangaDexMetadata(entry.externalMalId, entry.title, 0, 1);
      if (positiveNumber(metadata.chapterCount)) {
        entry.chapters = positiveNumber(metadata.chapterCount);
        entry.chapterCountIsCurrent = true;
      }
    } catch {
      // Keep the total explicitly partial when a live source is unavailable.
    }
  }));

  const totalPopularity = entries.reduce((sum, entry) => sum + entry.popularity, 0);
  const weightedScore = totalPopularity
    ? entries.reduce((sum, entry) => sum + Number(entry.score || 0) * entry.popularity, 0) / totalPopularity
    : 0;
  const animeEntries = entries.filter((entry) => entry.mediaType === "ANIME");
  const mangaEntries = entries.filter((entry) => entry.mediaType === "MANGA");
  const root = entries.find((entry) => entry.mal_id === rootId) || entries[0];
  const totalEpisodes = animeEntries.reduce((sum, entry) => sum + Number(entry.episodes || 0), 0);
  const totalChapters = mangaEntries.reduce((sum, entry) => sum + Number(entry.chapters || 0), 0);
  const unknownAnimeEpisodeEntries = animeEntries.filter(
    (entry) => !entry.episodes && ["TV", "TV_SHORT", "OVA", "ONA", "SPECIAL"].includes(entry.rawFormat),
  ).length;
  const unknownMangaChapterEntries = mangaEntries.filter((entry) => !entry.chapters).length;
  const watchMinutes = animeEntries.reduce((sum, entry) => {
    const episodes = Number(entry.episodes || 0);
    const duration = Number(entry.duration || 0);
    if (entry.rawFormat === "MOVIE") return sum + (duration || 120);
    if (episodes > 0) return sum + episodes * (duration || 24);
    if (duration > 0 && ["SPECIAL", "OVA", "ONA", "MUSIC"].includes(entry.rawFormat)) return sum + duration;
    return sum;
  }, 0);

  return {
    root,
    title: root.title,
    banner: root.banner_image || entries.find((entry) => entry.banner_image)?.banner_image || root.image,
    entries,
    edges,
    combinedScore: weightedScore ? weightedScore.toFixed(1) : null,
    totalPopularity,
    totalEpisodes,
    totalChapters,
    watchMinutes,
    episodeTotalIsGrowing: animeEntries.some((entry) => entry.episodeCountIsCurrent || entry.isOngoing),
    chapterTotalIsGrowing: mangaEntries.some((entry) => entry.chapterCountIsCurrent || entry.isOngoing),
    unknownAnimeEpisodeEntries,
    unknownMangaChapterEntries,
    firstRelease: entries[0]?.startDate || null,
    latestRelease: entries[entries.length - 1]?.endDate || entries[entries.length - 1]?.startDate || null,
  };
}

export async function getPopularManga(page = 1, perPage = 24, sort = "POPULARITY_DESC") {
  const query = `
    query ($page: Int, $perPage: Int, $sort: [MediaSort], $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        media(type: MANGA, sort: $sort, isAdult: $isAdult) {
          id
          title {
            english
            romaji
            userPreferred
          }
          coverImage {
            extraLarge
            large
            medium
          }
          averageScore
          popularity
          format
          countryOfOrigin
          chapters
          volumes
          status
          genres
          seasonYear
          startDate {
            year
          }
        }
      }
    }
  `;
  try {
    const data = await queryAniList(query, { page, perPage, sort: [sort], isAdult: matureQueryValue() });
    return {
      media: (data.Page.media || []).map((m) => ({
        mal_id: m.id,
        title: m.title?.english || m.title?.romaji || m.title?.userPreferred || "Manga",
        title_english: m.title?.english,
        images: {
          jpg: {
            image_url: m.coverImage?.large,
            large_image_url: m.coverImage?.extraLarge || m.coverImage?.large
          }
        },
        score: m.averageScore ? (m.averageScore / 10).toFixed(1) : "N/A",
        chapters: m.chapters,
        volumes: m.volumes,
        status: mapStatus(m.status),
        genres: m.genres || [],
        year: m.startDate?.year || m.seasonYear,
        countryOfOrigin: m.countryOfOrigin,
        format: mapMangaFormat(m.format, m.countryOfOrigin),
        type: mapMangaFormat(m.format, m.countryOfOrigin)
      })),
      pageInfo: data.Page.pageInfo
    };
  } catch {
    return { media: [], pageInfo: { hasNextPage: false } };
  }
}

export async function searchManga(search, perPage = 12) {
  const query = `
    query ($search: String, $perPage: Int, $isAdult: Boolean) {
      Page(page: 1, perPage: $perPage) {
        media(type: MANGA, search: $search, sort: SEARCH_MATCH, isAdult: $isAdult) {
          id
          title { english romaji userPreferred }
          coverImage { extraLarge large medium }
          averageScore
          format
          countryOfOrigin
          chapters
          volumes
          status
          genres
          startDate { year }
        }
      }
    }
  `;
  const data = await queryAniList(query, { search, perPage, isAdult: matureQueryValue() });
  return (data.Page.media || []).map((m) => ({
    mal_id: m.id,
    title: m.title?.english || m.title?.romaji || m.title?.userPreferred || "Manga",
    title_english: m.title?.english,
    images: { jpg: { image_url: m.coverImage?.large, large_image_url: m.coverImage?.extraLarge || m.coverImage?.large } },
    score: m.averageScore ? (m.averageScore / 10).toFixed(1) : null,
    chapters: m.chapters,
    volumes: m.volumes,
    status: mapStatus(m.status),
    genres: m.genres || [],
    year: m.startDate?.year,
    countryOfOrigin: m.countryOfOrigin,
    format: mapMangaFormat(m.format, m.countryOfOrigin),
    type: mapMangaFormat(m.format, m.countryOfOrigin),
  }));
}

export async function getAnimeByGenre(genre, perPage = 24, page = 1, sort = "FAVOURITES_DESC") {
  const query = `
    query ($genre: String, $perPage: Int, $page: Int, $sort: [MediaSort], $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          hasNextPage
        }
        media(type: ANIME, genre: $genre, sort: $sort, isAdult: $isAdult) {
          ${ANIME_FIELDS}
        }
      }
    }
  `;
  try {
    let sortArray;
    if (sort === "FAVOURITES_DESC") {
      sortArray = ["FAVOURITES_DESC", "SCORE_DESC"];
    } else if (sort === "SCORE_DESC") {
      sortArray = ["SCORE_DESC", "FAVOURITES_DESC"];
    } else if (sort === "POPULARITY_DESC") {
      sortArray = ["POPULARITY_DESC", "FAVOURITES_DESC"];
    } else if (sort === "START_DATE_DESC") {
      sortArray = ["START_DATE_DESC", "POPULARITY_DESC"];
    } else {
      sortArray = [sort, "FAVOURITES_DESC"];
    }

    const data = await queryAniList(query, { genre, perPage, page, sort: sortArray, isAdult: matureQueryValue() });
    return {
      media: (data.Page.media || []).map(mapAniListAnimeToJikan),
      pageInfo: data.Page.pageInfo
    };
  } catch {
    return { media: [], pageInfo: { hasNextPage: false } };
  }
}

export async function getMangaByGenre(genre, perPage = 24, page = 1, sort = "FAVOURITES_DESC") {
  const query = `
    query ($genre: String, $perPage: Int, $page: Int, $sort: [MediaSort], $isAdult: Boolean) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage }
        media(type: MANGA, genre: $genre, sort: $sort, isAdult: $isAdult) {
          id
          title { english romaji userPreferred }
          coverImage { extraLarge large medium }
          averageScore
          popularity
          favourites
          format
          countryOfOrigin
          chapters
          volumes
          status
          genres
          startDate { year }
          bannerImage
        }
      }
    }
  `;
  const sortArray = sort === "SCORE_DESC"
    ? ["SCORE_DESC", "FAVOURITES_DESC"]
    : sort === "POPULARITY_DESC"
      ? ["POPULARITY_DESC", "FAVOURITES_DESC"]
      : sort === "START_DATE_DESC"
        ? ["START_DATE_DESC", "POPULARITY_DESC"]
        : ["FAVOURITES_DESC", "SCORE_DESC"];
  try {
    const data = await queryAniList(query, { genre, perPage, page, sort: sortArray, isAdult: matureQueryValue() });
    return {
      media: (data.Page.media || []).map((manga) => ({
        mal_id: manga.id,
        title: manga.title?.english || manga.title?.romaji || manga.title?.userPreferred || "Manga",
        title_english: manga.title?.english,
        images: { jpg: { image_url: manga.coverImage?.large, large_image_url: manga.coverImage?.extraLarge || manga.coverImage?.large } },
        banner_image: manga.bannerImage,
        score: manga.averageScore ? (manga.averageScore / 10).toFixed(1) : null,
        popularity: manga.popularity || 0,
        favourites: manga.favourites || 0,
        chapters: manga.chapters,
        volumes: manga.volumes,
        status: mapStatus(manga.status),
        genres: manga.genres || [],
        year: manga.startDate?.year,
        countryOfOrigin: manga.countryOfOrigin,
        format: mapMangaFormat(manga.format, manga.countryOfOrigin),
        type: mapMangaFormat(manga.format, manga.countryOfOrigin),
      })),
      pageInfo: data.Page.pageInfo,
    };
  } catch {
    return { media: [], pageInfo: { hasNextPage: false } };
  }
}

export async function getGenreArtworks() {
  const query = `
    query ($isAdult: Boolean) {
      Action: Page(page: 1, perPage: 1) { media(genre: "Action", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Adventure: Page(page: 1, perPage: 1) { media(genre: "Adventure", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Fantasy: Page(page: 1, perPage: 1) { media(genre: "Fantasy", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Romance: Page(page: 1, perPage: 1) { media(genre: "Romance", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      SciFi: Page(page: 1, perPage: 1) { media(genre: "Sci-Fi", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Supernatural: Page(page: 1, perPage: 1) { media(genre: "Supernatural", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Drama: Page(page: 1, perPage: 1) { media(genre: "Drama", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Comedy: Page(page: 1, perPage: 1) { media(genre: "Comedy", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Mystery: Page(page: 1, perPage: 1) { media(genre: "Mystery", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Sports: Page(page: 1, perPage: 1) { media(genre: "Sports", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Horror: Page(page: 1, perPage: 1) { media(genre: "Horror", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      SliceOfLife: Page(page: 1, perPage: 1) { media(genre: "Slice of Life", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Psychological: Page(page: 1, perPage: 1) { media(genre: "Psychological", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Music: Page(page: 1, perPage: 1) { media(genre: "Music", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Thriller: Page(page: 1, perPage: 1) { media(genre: "Thriller", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      Mecha: Page(page: 1, perPage: 1) { media(genre: "Mecha", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
      MahouShoujo: Page(page: 1, perPage: 1) { media(genre: "Mahou Shoujo", sort: FAVOURITES_DESC, type: ANIME, isAdult: $isAdult) { coverImage { extraLarge large } title { english romaji userPreferred } } }
    }
  `;
  try {
    const data = await queryAniList(query, { isAdult: matureQueryValue() });
    const map = {};
    const keyToGenre = {
      Action: "Action",
      Adventure: "Adventure",
      Fantasy: "Fantasy",
      Romance: "Romance",
      SciFi: "Sci-Fi",
      Supernatural: "Supernatural",
      Drama: "Drama",
      Comedy: "Comedy",
      Mystery: "Mystery",
      Sports: "Sports",
      Horror: "Horror",
      SliceOfLife: "Slice of Life",
      Psychological: "Psychological",
      Music: "Music",
      Thriller: "Thriller",
      Mecha: "Mecha",
      MahouShoujo: "Mahou Shoujo",
    };
    Object.keys(keyToGenre).forEach((key) => {
      const genre = keyToGenre[key];
      const media = data[key]?.media?.[0];
      if (media) {
        map[genre] = {
          image: media.coverImage?.extraLarge || media.coverImage?.large,
          title: media.title?.english || media.title?.romaji || media.title?.userPreferred
        };
      }
    });
    return map;
  } catch {
    return {};
  }
}
