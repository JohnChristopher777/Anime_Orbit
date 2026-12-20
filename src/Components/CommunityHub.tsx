import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import SEO from "./SEO";
import Footer from "./Footer";
import ProgressiveImage from "./ProgressiveImage";
import SpotlightCard from "./ui/SpotlightCard";
import AnimatedTabs from "./ui/AnimatedTabs";
import SakugaButton from "./ui/SakugaButton";
import AnimateIcon from "./ui/AnimateIcon";
import { formatDateDDMMYYYY } from "../utils/dateFormat";
import {
  extractInlineMediaUrls,
  formatCommentScopeLabel,
  isMovieFormat,
  stripInlineMediaUrls,
} from "../utils/mediaLinks";
import {
  resolveCommunityIdentity,
  usePublicCommunityIdentities,
} from "../hooks/usePublicCommunityIdentities";
import {
  ArrowUpRight,
  BookOpen,
  Film,
  Info,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  ThumbsUp,
  Tv,
  X,
} from "lucide-react";

const COMMUNITY_CACHE_TTL_MS = 60_000;
let cachedThreadsSnapshot: {
  fetchedAt: number;
  comments: any[];
} | null = null;

interface SeriesThreadGroup {
  key: string;
  id: string;
  isManga: boolean;
  title: string;
  image: string;
  isMovie: boolean;
  route: string;
  comments: any[];
  rootCount: number;
  replyCount: number;
  totalLikes: number;
  contributors: number;
  latestAt: unknown;
  latestMillis: number;
  scopes: string[];
}

const resolveEntryMedia = (entry: any) => {
  const isManga = entry.mediaType === "MANGA" || Boolean(entry.mangaId);
  const mediaId = String(
    (isManga ? entry.mangaId : entry.animeId) || entry.mediaId || "",
  );
  return {
    isManga,
    id: mediaId,
    isMovie: !isManga && isMovieFormat(entry.animeType),
    title:
      entry.mangaTitle ||
      entry.animeTitle ||
      entry.title ||
      (isManga ? "Manga thread" : "Anime thread"),
    image: entry.mangaImage || entry.animeImage || "",
    route: isManga ? `/manga/${mediaId}` : `/anime/${mediaId}`,
  };
};

const toMillis = (val: any): number => {
  if (!val) return 0;
  if (typeof val.toMillis === "function") return val.toMillis();
  if (typeof val.toDate === "function") return val.toDate().getTime();
  const parsed = Date.parse(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
};

export const CommunityHub: React.FC = () => {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewMode = searchParams.get("view") === "history" ? "history" : "threads";

  const [comments, setComments] = useState<any[]>(
    () => cachedThreadsSnapshot?.comments || [],
  );
  const [myComments, setMyComments] = useState<any[]>([]);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(!cachedThreadsSnapshot);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [mediaFilter, setMediaFilter] = useState<"all" | "anime" | "manga" | "movie">("all");
  const [scopeFilter, setScopeFilter] = useState<string>("all");
  const [historyTab, setHistoryTab] = useState<"comments" | "reviews">("comments");
  const [searchQuery, setSearchQuery] = useState("");

  const loadThreads = async (forceRefresh = false) => {
    if (
      !forceRefresh &&
      cachedThreadsSnapshot &&
      Date.now() - cachedThreadsSnapshot.fetchedAt < COMMUNITY_CACHE_TTL_MS
    ) {
      setComments(cachedThreadsSnapshot.comments);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const commentsQuery = query(
        collection(db, "comments"),
        orderBy("createdAt", "desc"),
        limit(120),
      );
      const snap = await getDocs(commentsQuery);
      const fetched = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cachedThreadsSnapshot = { fetchedAt: Date.now(), comments: fetched };
      setComments(fetched);
    } catch {
      setLoadError("Could not load discussions right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadThreads(false);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setMyComments([]);
      setMyReviews([]);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    Promise.all([
      getDocs(query(collection(db, "comments"), where("userId", "==", currentUser.uid), limit(30))),
      getDocs(query(collection(db, "reviews"), where("userId", "==", currentUser.uid), limit(30))),
    ])
      .then(([commSnap, revSnap]) => {
        if (!active) return;
        setMyComments(
          commSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => toMillis((b as any).createdAt) - toMillis((a as any).createdAt)),
        );
        setMyReviews(
          revSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => toMillis((b as any).createdAt) - toMillis((a as any).createdAt)),
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser]);

  const publicIdentities = usePublicCommunityIdentities([
    ...comments,
    ...myComments,
    ...myReviews,
  ]);

  const seriesThreads = useMemo<SeriesThreadGroup[]>(() => {
    const map = new Map<string, SeriesThreadGroup>();
    comments.forEach((comm) => {
      const media = resolveEntryMedia(comm);
      if (!media.id) return;
      const key = `${media.isManga ? "manga" : "anime"}-${media.id}`;
      const existing = map.get(key);
      const millis = toMillis(comm.createdAt);
      const scopeLabel = formatCommentScopeLabel(comm);
      const likes = Array.isArray(comm.likes) ? comm.likes.length : 0;

      if (!existing) {
        map.set(key, {
          key,
          id: media.id,
          isManga: media.isManga,
          title: media.title,
          image: media.image,
          isMovie: media.isMovie,
          route: media.route,
          comments: [comm],
          rootCount: comm.parentId ? 0 : 1,
          replyCount: comm.parentId ? 1 : 0,
          totalLikes: likes,
          contributors: comm.userId ? 1 : 0,
          latestAt: comm.createdAt,
          latestMillis: millis,
          scopes: [scopeLabel],
        });
      } else {
        existing.comments.push(comm);
        if (comm.parentId) existing.replyCount += 1;
        else existing.rootCount += 1;
        existing.totalLikes += likes;
        if (millis > existing.latestMillis) {
          existing.latestMillis = millis;
          existing.latestAt = comm.createdAt;
        }
        if (!existing.scopes.includes(scopeLabel)) {
          existing.scopes.push(scopeLabel);
        }
        if (!existing.image && media.image) existing.image = media.image;
      }
    });

    return Array.from(map.values())
      .map((group) => ({
        ...group,
        contributors: new Set(group.comments.map((c) => c.userId).filter(Boolean)).size,
      }))
      .sort((a, b) => b.latestMillis - a.latestMillis);
  }, [comments]);

  const stats = useMemo(() => {
    const totalLikes = comments.reduce(
      (sum, c) => sum + (Array.isArray(c.likes) ? c.likes.length : 0),
      0,
    );
    return {
      series: seriesThreads.length,
      threads: comments.filter((c) => !c.parentId).length,
      replies: comments.filter((c) => Boolean(c.parentId)).length,
      likes: totalLikes,
    };
  }, [comments, seriesThreads.length]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seriesThreads.filter((group) => {
      if (mediaFilter === "anime" && group.isManga) return false;
      if (mediaFilter === "manga" && !group.isManga) return false;
      if (mediaFilter === "movie" && !group.isMovie) return false;
      if (
        scopeFilter !== "all" &&
        !group.scopes.some((s) => s.toLowerCase().startsWith(scopeFilter))
      ) {
        return false;
      }
      if (!q) return true;
      return (
        group.title.toLowerCase().includes(q) ||
        group.comments.some((c) =>
          String(c.text || c.content || "").toLowerCase().includes(q),
        )
      );
    });
  }, [seriesThreads, mediaFilter, scopeFilter, searchQuery]);

  const switchView = (next: "threads" | "history") => {
    const params = new URLSearchParams(searchParams);
    if (next === "history") params.set("view", "history");
    else params.delete("view");
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Community Discussions | Anime Helix"
        description="Join series-grouped anime and manga discussions by episode, season, chapter, or movie on Anime Helix. Open to read without signing in."
        keywords="anime discussions, episode threads, manga chapters discussion, Anime Helix community"
        url="https://animehelix.web.app/community"
        pageType="CollectionPage"
      />

      <main className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 space-y-5 w-full flex-1">
        {/* Clean editorial header — inline metrics, zero bloated KPI cards */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-white/10">
          <div className="min-w-0">
            <h1 className="font-montserrat text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {viewMode === "history" ? "My Activity" : "Community Discussions"}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              {viewMode === "history"
                ? `${myComments.length} comments · ${myReviews.length} reviews — click any entry to jump to its series page`
                : `${stats.series} active series · ${stats.threads} threads · ${stats.replies} replies · ${stats.likes} likes`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {currentUser && (
              <AnimatedTabs
                layoutId="community-view-mode"
                activeId={viewMode}
                onChange={switchView}
                ariaLabel="Community view mode"
                tabs={[
                  { id: "threads", label: "Discussions" },
                  { id: "history", label: "My Activity", count: myComments.length + myReviews.length },
                ]}
              />
            )}
            <SakugaButton
              variant="ghost"
              onClick={() => void loadThreads(true)}
              disabled={loading}
              aria-label="Refresh discussions"
              className="!px-3.5 !py-2 !text-xs"
            >
              <AnimateIcon animation="spin"><RefreshCw size={13} className={loading ? "animate-spin" : ""} /></AnimateIcon>
              <span className="hidden sm:inline">Refresh</span>
            </SakugaButton>
          </div>
        </header>

        {!currentUser && viewMode === "threads" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#121218]/90 px-3.5 py-2.5 text-xs text-neutral-300">
            <AnimateIcon animation="pop" animateOnMount><Info size={14} className="text-[#ffd700] flex-shrink-0" /></AnimateIcon>
            <span>Open to read without signing in. Sign in on any title page only to post, reply, or paste an inline GIF/image URL.</span>
          </div>
        )}

        {viewMode === "history" && currentUser ? (
          <section className="space-y-4">
            <AnimatedTabs
              layoutId="history-subtabs"
              variant="underline"
              activeId={historyTab}
              onChange={setHistoryTab}
              ariaLabel="Your activity type"
              tabs={[
                { id: "comments", label: "Comments", count: myComments.length },
                { id: "reviews", label: "Reviews", count: myReviews.length },
              ]}
            />

            {historyLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-28 rounded-2xl bg-white/[0.04] animate-pulse" />
                ))}
              </div>
            ) : historyTab === "comments" ? (
              myComments.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#111116]/90 py-14 text-center text-sm text-neutral-400">
                  No comments yet. Open any series thread to start a conversation.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {myComments.map((entry) => {
                    const media = resolveEntryMedia(entry);
                    const target = `${media.route}?tab=discussion#comment-${encodeURIComponent(entry.id)}`;
                    return (
                      <Link key={entry.id} to={target} className="block">
                        <SpotlightCard className="rounded-2xl p-4 flex gap-3.5 h-full">
                          {media.image && (
                            <ProgressiveImage
                              src={media.image}
                              alt={media.title}
                              wrapperClassName="w-12 aspect-[2/3] rounded-lg border border-white/10 flex-shrink-0"
                              className="w-full h-full object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-montserrat font-bold text-sm text-white truncate">
                                {media.title}
                              </span>
                              <span className="text-[10px] font-bold text-[#ffd700] bg-[#ffd700]/10 border border-[#ffd700]/25 px-2 py-0.5 rounded-full flex-shrink-0">
                                {formatCommentScopeLabel(entry)}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed">
                              {entry.text || entry.content}
                            </p>
                            <p className="text-[11px] text-neutral-500 pt-1">
                              {formatDateDDMMYYYY(entry.createdAt) || "Recently"} · Open thread →
                            </p>
                          </div>
                        </SpotlightCard>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : myReviews.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111116]/90 py-14 text-center text-sm text-neutral-400">
                No reviews yet. Visit any anime or manga page to share your rating.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {myReviews.map((entry) => {
                  const media = resolveEntryMedia(entry);
                  const target = `${media.route}?tab=reviews#review-${encodeURIComponent(entry.id)}`;
                  return (
                    <Link key={entry.id} to={target} className="block">
                      <SpotlightCard className="rounded-2xl p-4 flex gap-3.5 h-full">
                        {media.image && (
                          <ProgressiveImage
                            src={media.image}
                            alt={media.title}
                            wrapperClassName="w-12 aspect-[2/3] rounded-lg border border-white/10 flex-shrink-0"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-montserrat font-bold text-sm text-white truncate">
                              {media.title}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ffd700] bg-[#ffd700]/10 border border-[#ffd700]/25 px-2 py-0.5 rounded-full flex-shrink-0">
                              <Star size={11} fill="#ffd700" />
                              {entry.rating}/10
                            </span>
                          </div>
                          <p className="text-xs text-neutral-300 line-clamp-3 leading-relaxed">
                            {entry.text || entry.content}
                          </p>
                          <p className="text-[11px] text-neutral-500 pt-1">
                            {formatDateDDMMYYYY(entry.updatedAt || entry.createdAt) || "Recently"} · Edit review →
                          </p>
                        </div>
                      </SpotlightCard>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Single compact, responsive toolbar — content immediately visible above the fold */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <AnimatedTabs
                layoutId="community-media-filter"
                activeId={mediaFilter}
                onChange={setMediaFilter}
                ariaLabel="Filter discussions by format"
                tabs={[
                  { id: "all", label: "All" },
                  { id: "anime", label: "Anime", icon: <Tv size={13} /> },
                  { id: "manga", label: "Manga", icon: <BookOpen size={13} /> },
                  { id: "movie", label: "Movie", icon: <Film size={13} /> },
                ]}
              />

              <div className="relative w-full md:w-72">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 text-neutral-400 pointer-events-none"
                />
                <input
                  type="text"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter series or keywords..."
                  className="w-full rounded-full border border-white/12 bg-[#111116]/95 py-2 pl-9 pr-9 text-xs sm:text-sm text-white placeholder-neutral-500 outline-none focus:border-[#ffd700]/70 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear filter"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(["all", "overall", "season", "ep", "ch", "movie"] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScopeFilter(sc)}
                  className={`flex-shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold capitalize border transition-colors ${
                    scopeFilter === sc
                      ? "bg-[#ffd700]/15 text-[#ffd700] border-[#ffd700]/45"
                      : "bg-transparent text-neutral-400 border-white/10 hover:text-white hover:border-white/25"
                  }`}
                >
                  {sc === "ep" ? "Episode" : sc === "ch" ? "Chapter" : sc}
                </button>
              ))}
            </div>

            {loadError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs sm:text-sm text-red-200 flex items-center justify-between gap-3">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => void loadThreads(true)}
                  className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Series Thread Feed — straight into the actual anime/manga conversations */}
            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-52 rounded-2xl bg-white/[0.04] animate-pulse" />
                ))}
              </div>
            ) : filteredThreads.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredThreads.map((group) => {
                  const previewComments = group.comments
                    .filter((c) => !c.parentId)
                    .slice(0, 2);
                  return (
                    <SpotlightCard
                      key={group.key}
                      as="article"
                      className="rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
                    >
                      <div className="flex gap-3.5 items-start">
                        {group.image && (
                          <Link
                            to={`${group.route}?tab=discussion`}
                            className="flex-shrink-0 group"
                          >
                            <ProgressiveImage
                              src={group.image}
                              alt={group.title}
                              wrapperClassName="w-16 sm:w-[72px] aspect-[2/3] rounded-xl border border-white/10"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </Link>
                        )}
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`${group.route}?tab=discussion`}
                              className="font-montserrat font-extrabold text-base sm:text-lg text-white hover:text-[#ffd700] leading-snug line-clamp-1 transition-colors"
                            >
                              {group.title}
                            </Link>
                            <span className="flex-shrink-0 rounded-full bg-white/[0.1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-200 backdrop-blur-sm">
                              {group.isManga ? "Manga" : group.isMovie ? "Movie" : "Anime"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400">
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare size={12} className="text-neutral-500" />
                              {group.rootCount} {group.rootCount === 1 ? "thread" : "threads"}
                            </span>
                            <span>{group.replyCount} {group.replyCount === 1 ? "reply" : "replies"}</span>
                            <span className="inline-flex items-center gap-1">
                              <ThumbsUp size={12} className="text-[#ffd700]" />
                              {group.totalLikes}
                            </span>
                            <span>{formatDateDDMMYYYY(group.latestAt) || "Recent"}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {group.scopes.slice(0, 4).map((sc) => (
                              <span
                                key={sc}
                                className="rounded-full bg-[#ffd700]/14 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffd700]"
                              >
                                {sc}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-white/[0.08] pt-3">
                        {previewComments.map((comm) => {
                          const identity = resolveCommunityIdentity(comm, publicIdentities);
                          const rawText = String(comm.text || comm.content || "");
                          const mediaUrls = comm.isSpoiler
                            ? []
                            : extractInlineMediaUrls(rawText, 4);
                          const visibleText = comm.isSpoiler
                            ? ""
                            : mediaUrls.length > 0
                              ? stripInlineMediaUrls(rawText)
                              : rawText;
                          return (
                            <Link
                              key={comm.id}
                              to={`${group.route}?tab=discussion#comment-${encodeURIComponent(comm.id)}`}
                              className="block rounded-xl bg-white/[0.03] hover:bg-white/[0.06] px-3.5 py-2.5 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-neutral-200 truncate">
                                  {identity.displayName}
                                  <span className="text-neutral-500 font-normal ml-1.5">
                                    · {formatCommentScopeLabel(comm)}
                                  </span>
                                </span>
                                <span className="text-neutral-500 flex-shrink-0 whitespace-nowrap">
                                  {formatDateDDMMYYYY(comm.createdAt) || "Recent"}
                                </span>
                              </div>
                              {comm.isSpoiler ? (
                                <p className="text-xs text-amber-300/90 mt-1">
                                  Spoiler-protected — open thread to reveal
                                </p>
                              ) : (
                                <>
                                  {visibleText && (
                                    <p className="text-xs sm:text-[13px] text-neutral-300 whitespace-pre-wrap break-words mt-1 leading-relaxed">
                                      {visibleText}
                                    </p>
                                  )}
                                  {mediaUrls.length > 0 && (
                                    <div className={`comment-media-grid ${mediaUrls.length > 1 ? "is-multi" : ""}`}>
                                      {mediaUrls.map((mediaUrl) => (
                                        <img
                                          key={mediaUrl}
                                          src={mediaUrl}
                                          alt="Attached discussion media"
                                          className="comment-media-preview"
                                          loading="lazy"
                                          onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                          }}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </>
                              )}
                            </Link>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-0.5">
                        <Link
                          to={`${group.route}?tab=discussion`}
                          className="inline-flex items-center gap-1 text-xs font-montserrat font-bold text-[#ffd700] hover:text-[#ffe96b] transition-colors"
                        >
                          <span>Open discussion</span>
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-[#111116]/90 py-16 text-center text-sm text-neutral-400">
                No discussion threads match this filter yet.
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default CommunityHub;
