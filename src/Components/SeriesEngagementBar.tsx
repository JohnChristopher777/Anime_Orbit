import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Globe,
  MessageSquare,
  Star,
  ThumbsUp,
  User,
  Users,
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

    return {
      rootCount: rootComments.length,
      repliesCount: replies.length,
      reviewsCount: reviews.length,
      avgRating,
      totalLikes,
      contributorsCount: contributors.size,
      myActiveCount: currentUserId
        ? activeSection === "reviews"
          ? reviews.filter((r) => r.userId === currentUserId).length
          : comments.filter((c) => c.userId === currentUserId).length
        : 0,
    };
  }, [comments, reviews, currentUserId, activeSection]);

  return (
    <div
      aria-label="Community engagement summary"
      className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111116]/90 px-3.5 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-300">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare size={13} className="text-[#ffd700]" />
          <strong className="text-white">{metrics.rootCount}</strong> threads
          {metrics.repliesCount > 0 && (
            <span className="text-neutral-500">({metrics.repliesCount} replies)</span>
          )}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Star size={13} className="text-[#ffd700]" />
          <strong className="text-white">{metrics.reviewsCount}</strong> reviews
          {metrics.avgRating && (
            <span className="text-[#ffd700] font-semibold">· {metrics.avgRating}/10</span>
          )}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ThumbsUp size={13} className="text-[#ffd700]" />
          <strong className="text-white">{metrics.totalLikes}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 text-neutral-400">
          <Users size={13} />
          {metrics.contributorsCount}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {currentUserId && onScopeChange && (
          <div
            className="inline-flex rounded-full border border-white/10 bg-black/40 p-0.5 text-[11px] font-bold"
            role="group"
            aria-label="Filter community vs personal activity"
          >
            <button
              type="button"
              onClick={() => onScopeChange("all")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                scope === "all"
                  ? "bg-[#ffd700] text-black"
                  : "text-neutral-300 hover:text-white"
              }`}
            >
              <Globe size={11} />
              <span>All</span>
            </button>
            <button
              type="button"
              onClick={() => onScopeChange("mine")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                scope === "mine"
                  ? "bg-[#ffd700] text-black"
                  : "text-neutral-300 hover:text-white"
              }`}
            >
              <User size={11} />
              <span>Mine ({metrics.myActiveCount})</span>
            </button>
          </div>
        )}
        <Link
          to="/community"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-400 hover:text-[#ffd700] transition-colors"
        >
          <span>All threads</span>
          <ArrowUpRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default SeriesEngagementBar;
