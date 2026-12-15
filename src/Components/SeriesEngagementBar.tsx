import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  MessageSquare,
  Star,
  ThumbsUp,
  Users,
  User,
  Globe,
  ArrowUpRight,
} from "lucide-react";

interface SeriesEngagementBarProps {
  comments: any[];
  reviews: any[];
  currentUserId?: string | null;
  scope?: "all" | "mine";
  onScopeChange?: (scope: "all" | "mine") => void;
  activeSection?: "discussion" | "reviews";
}

export const SeriesEngagementBar: React.FC<SeriesEngagementBarProps> = ({
  comments,
  reviews,
  currentUserId,
  scope = "all",
  onScopeChange,
  activeSection = "discussion",
}) => {
  const metrics = useMemo(() => {
    const rootComments = comments.filter((c) => !c.parentId);
    const replies = comments.filter((c) => Boolean(c.parentId));
    const totalLikes = comments.reduce(
      (sum, c) => sum + (Array.isArray(c.likes) ? c.likes.length : 0),
      0,
    );
    const totalDislikes = comments.reduce(
      (sum, c) => sum + (Array.isArray(c.dislikes) ? c.dislikes.length : 0),
      0,
    );
    const ratedReviews = reviews.filter((r) => Number(r.rating) > 0);
    const avgRating = ratedReviews.length
      ? (
          ratedReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          ratedReviews.length
        ).toFixed(1)
      : null;

    const contributors = new Set<string>();
    comments.forEach((c) => c.userId && contributors.add(String(c.userId)));
    reviews.forEach((r) => r.userId && contributors.add(String(r.userId)));

    const totalInteractions =
      comments.length + reviews.length + totalLikes + totalDislikes;

    const myCommentsCount = currentUserId
      ? comments.filter((c) => c.userId === currentUserId).length
      : 0;
    const myReviewsCount = currentUserId
      ? reviews.filter((r) => r.userId === currentUserId).length
      : 0;

    return {
      rootCount: rootComments.length,
      repliesCount: replies.length,
      reviewsCount: reviews.length,
      avgRating,
      totalLikes,
      contributorsCount: contributors.size,
      totalInteractions,
      myCommentsCount,
      myReviewsCount,
    };
  }, [comments, reviews, currentUserId]);

  const myActiveCount =
    activeSection === "reviews"
      ? metrics.myReviewsCount
      : metrics.myCommentsCount;

  return (
    <section
      aria-label="Community engagement metrics"
      className="mb-5 rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl p-4 sm:p-5 shadow-[0_8px_32px_rgba(0,0,0,0.2)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700]">
            <Activity size={16} />
          </span>
          <div>
            <h3 className="font-montserrat text-sm font-bold text-white leading-tight">
              Series Engagement
            </h3>
            <p className="text-[11px] text-neutral-400">
              Live community pulse · Open to everyone
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {currentUserId && onScopeChange && (
            <div
              className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-0.5 text-xs font-bold"
              role="group"
              aria-label="Filter community vs personal activity"
            >
              <button
                type="button"
                onClick={() => onScopeChange("all")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all ${
                  scope === "all"
                    ? "bg-[#ffd700] text-black"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                <Globe size={12} />
                <span>All Community</span>
              </button>
              <button
                type="button"
                onClick={() => onScopeChange("mine")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all ${
                  scope === "mine"
                    ? "bg-[#ffd700] text-black"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                <User size={12} />
                <span>My Activity ({myActiveCount})</span>
              </button>
            </div>
          )}

          <Link
            to="/community"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] hover:border-[#ffd700]/50 hover:text-[#ffd700] px-3 py-1.5 text-[11px] font-bold text-neutral-300 transition-colors"
          >
            <span>Community Hub</span>
            <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <Activity size={13} className="text-[#ffd700]" />
            <span>Interactions</span>
          </div>
          <strong className="mt-1 block font-montserrat text-lg font-extrabold text-white">
            {metrics.totalInteractions}
          </strong>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <Star size={13} className="text-[#ffd700]" />
            <span>Reviews</span>
          </div>
          <strong className="mt-1 block font-montserrat text-lg font-extrabold text-white">
            {metrics.reviewsCount}
            {metrics.avgRating && (
              <span className="ml-1.5 text-xs font-bold text-[#ffd700]">
                ({metrics.avgRating}/10)
              </span>
            )}
          </strong>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <MessageSquare size={13} className="text-[#ffd700]" />
            <span>Discussions</span>
          </div>
          <strong className="mt-1 block font-montserrat text-lg font-extrabold text-white">
            {metrics.rootCount}
            {metrics.repliesCount > 0 && (
              <span className="ml-1.5 text-xs font-semibold text-neutral-400">
                +{metrics.repliesCount} replies
              </span>
            )}
          </strong>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <ThumbsUp size={13} className="text-[#ffd700]" />
            <span>Likes</span>
          </div>
          <strong className="mt-1 block font-montserrat text-lg font-extrabold text-white">
            {metrics.totalLikes}
          </strong>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <Users size={13} className="text-[#ffd700]" />
            <span>Contributors</span>
          </div>
          <strong className="mt-1 block font-montserrat text-lg font-extrabold text-white">
            {metrics.contributorsCount}
          </strong>
        </div>
      </div>
    </section>
  );
};

export default SeriesEngagementBar;
