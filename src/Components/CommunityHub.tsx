import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import SEO from "./SEO";
import Footer from "./Footer";
import ProgressiveImage from "./ProgressiveImage";
import { formatDateDDMMYYYY } from "../utils/dateFormat";
import {
  resolveCommunityIdentity,
  usePublicCommunityIdentities,
} from "../hooks/usePublicCommunityIdentities";
import {
  Activity,
  BookOpen,
  ExternalLink,
  Globe,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  ThumbsUp,
  Tv,
  User,
  Users,
  X,
} from "lucide-react";

const COMMUNITY_CACHE_TTL_MS = 60_000;
let cachedCommunitySnapshot: {
  fetchedAt: number;
  reviews: any[];
  comments: any[];
} | null = null;

const resolveEntryMedia = (entry: any) => {
  const isManga = entry.mediaType === "MANGA" || Boolean(entry.mangaId);
  const mediaId = String(
    (isManga ? entry.mangaId : entry.animeId) || entry.mediaId || "",
  );
  return {
    isManga,
    id: mediaId,
    title:
      entry.mangaTitle ||
      entry.animeTitle ||
      entry.title ||
      (isManga ? "Manga details" : "Anime details"),
    image: entry.mangaImage || entry.animeImage || "",
    route: isManga ? `/manga/${mediaId}` : `/anime/${mediaId}`,
  };
};

export const CommunityHub: React.FC = () => {
  const { currentUser } = useAuth();
  const [reviews, setReviews] = useState<any[]>(
    () => cachedCommunitySnapshot?.reviews || [],
  );
  const [comments, setComments] = useState<any[]>(
    () => cachedCommunitySnapshot?.comments || [],
  );
  const [loading, setLoading] = useState(!cachedCommunitySnapshot);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState<"reviews" | "discussions">(
    "reviews",
  );
  const [mediaFilter, setMediaFilter] = useState<"all" | "anime" | "manga">(
    "all",
  );
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadCommunityData = async (forceRefresh = false) => {
    if (
      !forceRefresh &&
      cachedCommunitySnapshot &&
      Date.now() - cachedCommunitySnapshot.fetchedAt < COMMUNITY_CACHE_TTL_MS
    ) {
      setReviews(cachedCommunitySnapshot.reviews);
      setComments(cachedCommunitySnapshot.comments);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const reviewsQuery = query(
        collection(db, "reviews"),
        orderBy("createdAt", "desc"),
        limit(60),
      );
      const commentsQuery = query(
        collection(db, "comments"),
        orderBy("createdAt", "desc"),
        limit(80),
      );

      const [reviewsSnap, commentsSnap] = await Promise.all([
        getDocs(reviewsQuery),
        getDocs(commentsQuery),
      ]);

      const fetchedReviews = reviewsSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      const fetchedComments = commentsSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      cachedCommunitySnapshot = {
        fetchedAt: Date.now(),
        reviews: fetchedReviews,
        comments: fetchedComments,
      };
      setReviews(fetchedReviews);
      setComments(fetchedComments);
    } catch {
      setLoadError(
        "Could not load community activity right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCommunityData(false);
  }, []);

  const publicIdentities = usePublicCommunityIdentities([
    ...reviews,
    ...comments,
  ]);

  const metrics = useMemo(() => {
    const rated = reviews.filter((r) => Number(r.rating) > 0);
    const avgScore = rated.length
      ? (
          rated.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          rated.length
        ).toFixed(1)
      : "—";
    const totalLikes = comments.reduce(
      (sum, c) => sum + (Array.isArray(c.likes) ? c.likes.length : 0),
      0,
    );
    const contributors = new Set<string>();
    reviews.forEach((r) => r.userId && contributors.add(String(r.userId)));
    comments.forEach((c) => c.userId && contributors.add(String(c.userId)));
    return {
      totalInteractions: reviews.length + comments.length + totalLikes,
      reviewsCount: reviews.length,
      avgScore,
      commentsCount: comments.length,
      totalLikes,
      contributorsCount: contributors.size,
    };
  }, [reviews, comments]);

  const filterEntry = (entry: any) => {
    const media = resolveEntryMedia(entry);
    if (mediaFilter === "anime" && media.isManga) return false;
    if (mediaFilter === "manga" && !media.isManga) return false;
    if (scope === "mine" && currentUser && entry.userId !== currentUser.uid) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const identity = resolveCommunityIdentity(entry, publicIdentities);
    return [
      media.title,
      entry.text,
      entry.content,
      identity.displayName,
      identity.profileHandle,
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
  };

  const filteredReviews = useMemo(
    () => reviews.filter(filterEntry),
    [reviews, mediaFilter, scope, currentUser, searchQuery, publicIdentities],
  );
  const filteredComments = useMemo(
    () => comments.filter(filterEntry),
    [comments, mediaFilter, scope, currentUser, searchQuery, publicIdentities],
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Community Reviews & Discussions | Anime Helix"
        description="Explore public anime and manga reviews, ratings, spoiler-safe discussions, and live community engagement metrics on Anime Helix."
        keywords="anime reviews, manga reviews, anime discussions, community ratings, Anime Helix"
        url="https://animehelix.web.app/community"
        pageType="CollectionPage"
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-14 space-y-6 w-full flex-1">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#ffd700]/15 border border-[#ffd700]/35 text-[#ffd700] flex-shrink-0">
              <Globe size={22} />
            </span>
            <div>
              <h1 className="font-montserrat text-2xl sm:text-3xl font-extrabold text-white">
                Community Reviews & Discussions
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                Browse public reviews, ratings, and discussions across anime and
                manga—no sign-in required to explore.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {currentUser && (
              <>
                <Link
                  to="/my-reviews"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:border-[#ffd700] hover:text-[#ffd700] px-3.5 py-2 text-xs font-bold text-neutral-200 transition-colors"
                >
                  <MessageCircle size={14} />
                  <span>My Reviews</span>
                </Link>
                <Link
                  to="/my-comments"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:border-[#ffd700] hover:text-[#ffd700] px-3.5 py-2 text-xs font-bold text-neutral-200 transition-colors"
                >
                  <MessageSquare size={14} />
                  <span>My Comments</span>
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => void loadCommunityData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ffd700]/35 bg-[#ffd700]/10 hover:bg-[#ffd700] text-[#ffd700] hover:text-black px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Community Engagement Metrics */}
        <section
          aria-label="Global community engagement metrics"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
        >
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <Activity size={13} className="text-[#ffd700]" />
              Total Interactions
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-white">
              {metrics.totalInteractions}
            </strong>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <MessageCircle size={13} className="text-[#ffd700]" />
              Reviews
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-white">
              {metrics.reviewsCount}
            </strong>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <Star size={13} className="text-[#ffd700]" />
              Avg Rating
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-[#ffd700]">
              {metrics.avgScore}
              {metrics.avgScore !== "—" ? " / 10" : ""}
            </strong>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <MessageSquare size={13} className="text-[#ffd700]" />
              Discussions
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-white">
              {metrics.commentsCount}
            </strong>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <ThumbsUp size={13} className="text-[#ffd700]" />
              Likes
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-white">
              {metrics.totalLikes}
            </strong>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
              <Users size={13} className="text-[#ffd700]" />
              Contributors
            </span>
            <strong className="mt-1.5 block font-montserrat text-xl font-extrabold text-white">
              {metrics.contributorsCount}
            </strong>
          </div>
        </section>

        {/* Controls: Tabs + Media Filter + Personal vs Community + Search */}
        <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-bold font-montserrat transition-all ${
                  activeTab === "reviews"
                    ? "bg-[#ffd700] text-black shadow-md"
                    : "bg-white/5 text-neutral-300 hover:text-white"
                }`}
              >
                <Star size={14} />
                <span>All Reviews ({filteredReviews.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("discussions")}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-bold font-montserrat transition-all ${
                  activeTab === "discussions"
                    ? "bg-[#ffd700] text-black shadow-md"
                    : "bg-white/5 text-neutral-300 hover:text-white"
                }`}
              >
                <MessageSquare size={14} />
                <span>All Discussions ({filteredComments.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-1 text-xs font-bold">
                {(["all", "anime", "manga"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setMediaFilter(kind)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 capitalize transition-colors ${
                      mediaFilter === kind
                        ? "bg-[#ffd700] text-black"
                        : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    {kind === "anime" && <Tv size={12} />}
                    {kind === "manga" && <BookOpen size={12} />}
                    <span>{kind}</span>
                  </button>
                ))}
              </div>

              {currentUser && (
                <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setScope("all")}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                      scope === "all"
                        ? "bg-[#ffd700] text-black"
                        : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    <Globe size={12} />
                    <span>Community</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("mine")}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                      scope === "mine"
                        ? "bg-[#ffd700] text-black"
                        : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    <User size={12} />
                    <span>Mine</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
            />
            <input
              type="text"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by series title, reviewer, or keywords..."
              aria-label="Search community reviews and discussions"
              className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-10 pr-10 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#ffd700]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear community search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </section>

        {loadError && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 flex items-center justify-between gap-3">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadCommunityData(true)}
              className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold hover:bg-red-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 rounded-2xl bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : activeTab === "reviews" ? (
          filteredReviews.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredReviews.map((rev) => {
                const media = resolveEntryMedia(rev);
                const identity = resolveCommunityIdentity(rev, publicIdentities);
                const reviewRoute = `${media.route}?tab=reviews#review-${encodeURIComponent(rev.id)}`;
                return (
                  <article
                    key={rev.id}
                    className="rounded-2xl border border-white/10 bg-neutral-900/60 hover:border-[#ffd700]/35 p-4 sm:p-5 flex gap-4 transition-all"
                  >
                    {media.image && (
                      <Link to={reviewRoute} className="flex-shrink-0">
                        <ProgressiveImage
                          src={media.image}
                          alt={media.title}
                          wrapperClassName="w-16 h-24 rounded-xl border border-white/10"
                          className="w-full h-full object-cover"
                        />
                      </Link>
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={reviewRoute}
                            className="font-montserrat font-bold text-sm sm:text-base text-white hover:text-[#ffd700] inline-flex items-center gap-1 truncate max-w-full"
                          >
                            <span className="truncate">{media.title}</span>
                            <ExternalLink size={13} className="flex-shrink-0" />
                          </Link>
                          <div className="flex items-center gap-2 text-xs text-neutral-400 mt-0.5 flex-wrap">
                            <Link
                              to={`/user/${encodeURIComponent(identity.profileHandle)}`}
                              className="font-semibold text-neutral-200 hover:text-[#ffd700]"
                            >
                              {identity.displayName}
                            </Link>
                            <span>·</span>
                            <span>
                              {formatDateDDMMYYYY(
                                rev.updatedAt || rev.createdAt,
                              ) || "Recently"}
                            </span>
                            <span className="uppercase text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                              {media.isManga ? "Manga" : "Anime"}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd700]/15 border border-[#ffd700]/35 px-2.5 py-1 text-xs font-bold text-[#ffd700] flex-shrink-0">
                          <Star size={12} fill="#ffd700" />
                          {Number(rev.rating || 0)}/10
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed line-clamp-4 whitespace-pre-line">
                        {rev.text || rev.content}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-neutral-900/40 py-16 text-center text-sm text-neutral-400">
              No community reviews match this filter yet.
            </div>
          )
        ) : filteredComments.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredComments.map((comm) => {
              const media = resolveEntryMedia(comm);
              const identity = resolveCommunityIdentity(comm, publicIdentities);
              const discussionRoute = `${media.route}?tab=discussion#comment-${encodeURIComponent(comm.id)}`;
              return (
                <article
                  key={comm.id}
                  className="rounded-2xl border border-white/10 bg-neutral-900/60 hover:border-[#ffd700]/35 p-4 sm:p-5 flex gap-4 transition-all"
                >
                  {media.image && (
                    <Link to={discussionRoute} className="flex-shrink-0">
                      <ProgressiveImage
                        src={media.image}
                        alt={media.title}
                        wrapperClassName="w-16 h-24 rounded-xl border border-white/10"
                        className="w-full h-full object-cover"
                      />
                    </Link>
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={discussionRoute}
                          className="font-montserrat font-bold text-sm sm:text-base text-white hover:text-[#ffd700] inline-flex items-center gap-1 truncate max-w-full"
                        >
                          <span className="truncate">{media.title}</span>
                          <ExternalLink size={13} className="flex-shrink-0" />
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-neutral-400 mt-0.5 flex-wrap">
                          <Link
                            to={`/user/${encodeURIComponent(identity.profileHandle)}`}
                            className="font-semibold text-neutral-200 hover:text-[#ffd700]"
                          >
                            {identity.displayName}
                          </Link>
                          <span>·</span>
                          <span>
                            {formatDateDDMMYYYY(comm.createdAt) || "Recently"}
                          </span>
                          {comm.parentId && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                              Reply
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-xs font-semibold text-neutral-300 flex-shrink-0">
                        <ThumbsUp size={12} className="text-[#ffd700]" />
                        {comm.likes?.length || 0}
                      </span>
                    </div>
                    {comm.isSpoiler ? (
                      <Link
                        to={discussionRoute}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200"
                      >
                        Spoiler-protected comment · Open discussion to view
                      </Link>
                    ) : (
                      <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed line-clamp-3 whitespace-pre-line">
                        {comm.text || comm.content}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-neutral-900/40 py-16 text-center text-sm text-neutral-400">
            No community discussions match this filter yet.
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default CommunityHub;
