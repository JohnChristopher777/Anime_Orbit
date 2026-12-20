import React, { useEffect, useState, useRef, useMemo } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import styled from "styled-components";
import {
  getAnimeDetailsCombined,
  getAnimeCharacters,
  getAnimeStaff,
  getMediaGuidePage,
} from "../services/anilist";
import { useFavourites } from "../context/FavouritesContext";
import { useWatchlist } from "../context/WatchlistContext";
import { useAuth } from "../context/AuthContext";
import AuthModal from "./AuthModal";
import SEO from "./SEO";
import { db } from "../firebase/config";
import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  serverTimestamp,
  updateDoc,
  setDoc,
  doc,
  arrayUnion,
  arrayRemove,
  deleteDoc,
  limit,
} from "firebase/firestore";
import {
  Star,
  Heart,
  Share2,
  Play,
  ArrowLeft,
  Calendar,
  Tv,
  Award,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  BookOpen,
  AlertTriangle,
  Eye,
  EyeOff,
  ThumbsUp,
  ThumbsDown,
  Flag,
  Reply,
  Send,
  Layers3,
  ListTodo,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { toast } from "react-toastify";
import { sanitizeInput, checkRateLimit } from "../utils/security";
import ProgressiveImage from "./ProgressiveImage";
import AppDropdown from "./AppDropdown";
import Footer from "./Footer";
import MediaEntryDialog from "./MediaEntryDialog";
import ProgressRoadmapDialog from "./ProgressRoadmapDialog";
import { statusAtKnownTotal } from "../utils/trackingStatus";
import ScoreSlider from "./ScoreSlider";
import { useProfileIdentity } from "../hooks/useProfileIdentity";
import { resolveCommunityIdentity, usePublicCommunityIdentities } from "../hooks/usePublicCommunityIdentities";
import { deleteCommunityEntryTree } from "../services/communityModeration";
import SeriesEngagementBar from "./SeriesEngagementBar";
import AnimatedTabs from "./ui/AnimatedTabs";
import SakugaButton from "./ui/SakugaButton";
import Card3D from "./ui/Card3D";
import HankoCounter from "./ui/HankoCounter";
import SakugaSlider from "./ui/SakugaSlider";
import StatusStampPicker from "./ui/StatusStampPicker";
import TapePullStrip from "./ui/TapePullStrip";
import AutoHeight from "./ui/AutoHeight";
import { triggerSakugaFromElement } from "./ui/SakugaCanvas";
import { formatDateDDMMYYYY } from "../utils/dateFormat";
import {
  extractInlineMediaUrls,
  formatCommentScopeLabel,
  isMovieFormat,
  stripInlineMediaUrls,
  type DiscussionScope,
} from "../utils/mediaLinks";

const PLATFORM_COLORS: Record<string, string> = {
  crunchyroll: "#f47521",
  hulu: "#1ce783",
  netflix: "#e50914",
  "bilibili tv": "#fb7299",
  bilibili: "#fb7299",
  iq: "#00b8f0",
  wetv: "#00d66b",
  youtube: "#ff0033",
  hoopla: "#2aa7df",
  hidive: "#00a8e1",
  amazon: "#00a8e1",
};

const getPlatformColor = (site: string, suppliedColor?: string) =>
  suppliedColor || PLATFORM_COLORS[site.toLowerCase()] || "#ffd700";

const getStreamTag = (link: any) => {
  const details = `${link?.notes || ""} ${link?.language || ""}`.toLowerCase();
  if (details.includes("4k") || details.includes("uhd")) return "4K";
  if (details.includes("dub") && details.includes("sub")) return "Sub & Dub";
  if (details.includes("dub")) return "Dub";
  if (details.includes("sub")) return "Sub";
  if (details.includes("hd")) return "HD";
  return link?.language || "Official";
};

const highlightedCommentText = (value: unknown, names: string[] = []) => {
  const escapedNames = [...new Set(names.map((name) => name.trim()).filter(Boolean))]
    .sort((left, right) => right.length - left.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = new RegExp(`(@(?:${escapedNames.length ? `${escapedNames.join("|")}|` : ""}[A-Za-z0-9_.-]+))`, "g");
  return String(value || "").split(matcher).map((part, index) =>
    part.startsWith("@")
      ? <mark className="comment-mention" key={`${part}-${index}`}>{part}</mark>
      : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>,
  );
};

export const AnimeItem: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Anime Data State
  const [anime, setAnime] = useState<any>({});
  const [loadError, setLoadError] = useState(false);
  const [characters, setCharacters] = useState<any[]>([]);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [relations, setRelations] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [visibleCharCount, setVisibleCharCount] = useState(24);
  const [visibleStaffCount, setVisibleStaffCount] = useState(16);
  const [charPage, setCharPage] = useState(1);
  const [hasMoreChars, setHasMoreChars] = useState(true);
  const [loadingMoreChars, setLoadingMoreChars] = useState(false);
  const [staffPage, setStaffPage] = useState(1);
  const [hasMoreStaff, setHasMoreStaff] = useState(true);
  const [loadingMoreStaff, setLoadingMoreStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [charSearch, setCharSearch] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [activeTab, setActiveTab] = useState<string>(
    () => searchParams.get("tab") || "overview",
  );
  const [showMore, setShowMore] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Lightbox State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Discussion Comments State & Spoiler Safety
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isCommentSpoiler, setIsCommentSpoiler] = useState(false);
  const [commentScope, setCommentScope] = useState<DiscussionScope>("overall");
  const [commentScopeNumber, setCommentScopeNumber] = useState("");
  const [commentScopeFilter, setCommentScopeFilter] = useState<"all" | DiscussionScope>("all");
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [postingComment, setPostingComment] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [postingReply, setPostingReply] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});

  // Reviews State
  const [reviews, setReviews] = useState<any[]>([]);
  const [newReviewText, setNewReviewText] = useState("");
  const [newReviewRating, setNewReviewRating] = useState(10);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [postingReview, setPostingReview] = useState(false);
  const [reviewEditorOpen, setReviewEditorOpen] = useState(false);
  const [trailerLoaded, setTrailerLoaded] = useState(false);
  const [trailerCandidateIndex, setTrailerCandidateIndex] = useState(0);
  const { addToFavourites, removeFromFavourites, isFavourite } =
    useFavourites();
  const { currentUser } = useAuth();
  const profileIdentity = useProfileIdentity();
  const publicCommunityIdentities = usePublicCommunityIdentities([...comments, ...reviews]);
  const mentionNames = useMemo(
    () => Object.values(publicCommunityIdentities as Record<string, any>).flatMap((entry: any) => [entry?.displayName, entry?.profileHandle]).filter(Boolean),
    [publicCommunityIdentities],
  );
  const currentUserReview = useMemo(
    () => currentUser ? reviews.find((review) => review.userId === currentUser.uid) : null,
    [currentUser, reviews],
  );
  const loadedReviewDraft = useRef("");
  const { watchlist, updateAnimeStatus, getAnimeStatus, updateWatchlistEntry } =
    useWatchlist();
  const [detailProgress, setDetailProgress] = useState(0);
  const [progressSaving, setProgressSaving] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  useEffect(() => {
    if (!currentUserReview) {
      loadedReviewDraft.current = "";
      return;
    }
    if (loadedReviewDraft.current === currentUserReview.id) return;
    loadedReviewDraft.current = currentUserReview.id;
    setNewReviewText(currentUserReview.text || currentUserReview.content || "");
    setNewReviewRating(Number(currentUserReview.rating || 10));
  }, [currentUserReview]);

  useEffect(() => {
    const requestedReview = searchParams.get("editReview");
    if (currentUserReview && requestedReview && (requestedReview === "mine" || requestedReview === currentUserReview.id)) {
      setReviewEditorOpen(true);
    }
  }, [currentUserReview, searchParams]);

  useEffect(() => {
    setTrailerLoaded(false);
    setTrailerCandidateIndex(0);
  }, [id]);

  const [communityScope, setCommunityScope] = useState<"all" | "mine">("all");

  useEffect(() => {
    if (commentsLoading || activeTab !== "discussion" || !window.location.hash) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    const targetCommentId = targetId.replace(/^comment-/, "");
    const targetReply = comments.find((entry) => entry.id === targetCommentId && entry.parentId);
    if (targetReply?.parentId) {
      setExpandedReplies((current) => ({ ...current, [targetReply.parentId]: true }));
    }
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [commentsLoading, activeTab, comments.length]);

  useEffect(() => {
    if (reviewsLoading || activeTab !== "reviews" || !window.location.hash) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    if (!targetId.startsWith("review-")) return;
    const timer = window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    return () => window.clearTimeout(timer);
  }, [reviewsLoading, activeTab, reviews.length]);

  const {
    title,
    title_english,
    title_japanese,
    synopsis,
    trailer,
    duration,
    images,
    rank,
    score,
    status,
    genres,
    studios,
    producers,
    source,
    type,
    episodes: totalEpisodes,
    mal_id,
    year,
    externalLinks,
  } = anime || {};

  const displayTitle = title_english || title || "Anime Details";

  const isFav = mal_id ? isFavourite(mal_id) : false;
  const currentStatus = mal_id ? getAnimeStatus(mal_id) : null;
  const trackedAnime = mal_id
    ? watchlist.find((item) => item.mal_id === mal_id)
    : undefined;

  useEffect(() => {
    setDetailProgress(Number(trackedAnime?.progress || 0));
  }, [trackedAnime?.mal_id, trackedAnime?.progress]);

  useEffect(() => {
    if (
      !trackedAnime ||
      !totalEpisodes ||
      (Number(trackedAnime.episodes || 0) === Number(totalEpisodes) &&
        trackedAnime.releaseStatus === (status || ""))
    )
      return;
    void updateWatchlistEntry(trackedAnime.mal_id, {
      episodes: Number(totalEpisodes),
      releaseStatus: status || "",
    });
  }, [trackedAnime?.mal_id, trackedAnime?.episodes, trackedAnime?.releaseStatus, totalEpisodes, status]);

  const saveDetailProgress = async (nextProgress: number) => {
    if (!trackedAnime) return;
    const normalized = Math.max(
      0,
      Math.min(Number(totalEpisodes || Infinity), nextProgress),
    );
    const nextStatus =
      totalEpisodes && normalized >= totalEpisodes
        ? statusAtKnownTotal(status)
        : trackedAnime.status === "Completed" ||
            trackedAnime.status === "Caught Up" ||
            (normalized > 0 && trackedAnime.status === "Plan to Watch")
          ? "Watching"
          : trackedAnime.status;
    setDetailProgress(normalized);
    setProgressSaving(true);
    try {
      await updateWatchlistEntry(trackedAnime.mal_id, {
        status: nextStatus,
        progress: normalized,
        releaseStatus: status || "",
      });
    } finally {
      setProgressSaving(false);
    }
  };

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (
      requestedTab &&
      [
        "overview",
        "episodes",
        "characters",
        "staff",
        "related",
        "discussion",
        "reviews",
      ].includes(requestedTab)
    )
      setActiveTab(requestedTab);
  }, [searchParams]);

  // Fetch anime data
  useEffect(() => {
    let active = true;
    const applyData = (data: any) => {
      if (!active) return;
      setAnime(data.anime || {});
      setCharacters(data.characters || []);
      setEpisodes(data.episodes || []);
      setRelations(data.relations || []);
      setStaff(data.staff || []);
      setLoading(false);
    };
    const fetchAllData = async () => {
      if (!id) return;
      setLoading(true);
      setLoadError(false);
      setAnime({});
      setCharPage(1);
      setHasMoreChars(true);
      setStaffPage(1);
      setHasMoreStaff(true);
      setVisibleCharCount(24);
      setVisibleStaffCount(16);
      try {
        const data = await getAnimeDetailsCombined(parseInt(id, 10), {
          onPrimary: applyData,
        });
        applyData(data);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchAllData();
    return () => {
      active = false;
    };
  }, [id]);

  // Auto-fetch all remaining character pages when user searches
  useEffect(() => {
    if (!charSearch.trim() || !id || !hasMoreChars || loadingMoreChars) return;
    const fetchRemainingCharacters = async () => {
      try {
        let cur = charPage;
        let more = true;
        while (more && cur < 12) {
          const next = cur + 1;
          const res = await getAnimeCharacters(parseInt(id, 10), next, 25);
          if (res.characters && res.characters.length > 0) {
            setCharacters((prev) => [...prev, ...res.characters]);
            cur = next;
            more = res.pageInfo?.hasNextPage ?? false;
          } else {
            more = false;
          }
        }
        setCharPage(cur);
        setHasMoreChars(more);
      } catch {
        // Handled
      }
    };
    fetchRemainingCharacters();
  }, [charSearch, id, hasMoreChars, charPage, loadingMoreChars]);

  const loadMoreCharacters = async () => {
    if (!id || loadingMoreChars) return;
    if (visibleCharCount < characters.length) {
      setVisibleCharCount((prev) => prev + 24);
      return;
    }
    if (!hasMoreChars) return;
    setLoadingMoreChars(true);
    try {
      const nextPage = charPage + 1;
      const res = await getAnimeCharacters(parseInt(id, 10), nextPage, 25);
      if (res.characters && res.characters.length > 0) {
        setCharacters((prev) => [...prev, ...res.characters]);
        setCharPage(nextPage);
        setVisibleCharCount((prev) => prev + res.characters.length);
        setHasMoreChars(res.pageInfo?.hasNextPage ?? false);
      } else {
        setHasMoreChars(false);
      }
    } catch {
      setHasMoreChars(false);
    } finally {
      setLoadingMoreChars(false);
    }
  };

  const loadMoreStaff = async () => {
    if (!id || loadingMoreStaff) return;
    if (visibleStaffCount < staff.length) {
      setVisibleStaffCount((prev) => prev + 16);
      return;
    }
    if (!hasMoreStaff) return;
    setLoadingMoreStaff(true);
    try {
      const nextPage = staffPage + 1;
      const res = await getAnimeStaff(parseInt(id, 10), nextPage, 25);
      if (res.staff && res.staff.length > 0) {
        setStaff((prev) => [...prev, ...res.staff]);
        setStaffPage(nextPage);
        setVisibleStaffCount((prev) => prev + res.staff.length);
        setHasMoreStaff(res.pageInfo?.hasNextPage ?? false);
      } else {
        setHasMoreStaff(false);
      }
    } catch {
      setHasMoreStaff(false);
    } finally {
      setLoadingMoreStaff(false);
    }
  };

  // Merged Anime & Character Artwork Gallery (Strictly anime art only - no voice actors/staff photos)
  const mergedGalleryImages = useMemo(() => {
    const list: any[] = [];
    if (anime.images?.jpg?.large_image_url) {
      list.push({
        url: anime.images.jpg.large_image_url,
        caption: `${displayTitle} - Main Poster`,
        type: "Poster",
      });
    }
    if (anime.banner_image) {
      list.push({
        url: anime.banner_image,
        caption: `${displayTitle} - Official Banner`,
        type: "Banner",
      });
    }
    characters.forEach((char) => {
      if (char.character?.images?.jpg?.image_url) {
        list.push({
          url: char.character.images.jpg.image_url,
          caption: `${char.character.name} (${char.role || "Character"})`,
          type: "Character",
        });
      }
    });
    relations.forEach((rel) => {
      rel.entry?.forEach((entry: any) => {
        if (entry.image) {
          list.push({
            url: entry.image,
            caption: `${entry.name} (${rel.relation})`,
            type: "Relation",
          });
        }
      });
    });
    return list;
  }, [anime, characters, relations, displayTitle]);

  const [galleryTitle, setGalleryTitle] = useState("Anime & Character Artwork");
  const activeGalleryList = mergedGalleryImages;

  const openLightboxAt = (imageUrl: string) => {
    if (!imageUrl) return;
    setGalleryTitle("Anime & Character Artwork");
    const index = mergedGalleryImages.findIndex((img) => img.url === imageUrl);
    setLightboxIndex(index !== -1 ? index : 0);
    setLightboxOpen(true);
  };

  const openCharGallery = (imageUrl?: string) => {
    if (!imageUrl) return;
    openLightboxAt(imageUrl);
  };

  const nextLightboxImage = () => {
    if (activeGalleryList.length === 0) return;
    setLightboxIndex((prev) => (prev + 1) % activeGalleryList.length);
  };

  const prevLightboxImage = () => {
    if (activeGalleryList.length === 0) return;
    setLightboxIndex(
      (prev) =>
        (prev - 1 + activeGalleryList.length) % activeGalleryList.length,
    );
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") nextLightboxImage();
      if (e.key === "ArrowLeft") prevLightboxImage();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, activeGalleryList.length]);

  // Firestore comments listener (safe in-memory sort prevents assertion crashes & missing index errors)
  useEffect(() => {
    if (!id) return;
    try {
      const commentsRef = collection(db, "comments");
      const numericId = Number(id);
      const animeIds = Number.isFinite(numericId)
        ? [id.toString(), numericId]
        : [id.toString()];
      const q = query(commentsRef, where("animeId", "in", animeIds), limit(120));
      const applySnapshot = (snapshot: any) => {
        const fetched = snapshot.docs
          .map((doc: any) => ({ id: doc.id, ...doc.data() }))
          .sort((a: any, b: any) => {
            const tA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
            const tB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
            return tB - tA;
          });
        setComments(fetched);
        setCommentsLoading(false);
      };
      const unsubscribe = onSnapshot(q, applySnapshot, async () => {
        try {
          applySnapshot(await getDocs(q));
        } catch {
          setCommentsLoading(false);
        }
      });
      return () => {
        try {
          unsubscribe();
        } catch {
          // Ignore
        }
      };
    } catch {
      setCommentsLoading(false);
    }
  }, [id]);

  // Firestore reviews listener (safe in-memory sort prevents assertion crashes & missing index errors)
  useEffect(() => {
    if (!id) return;
    try {
      const reviewsRef = collection(db, "reviews");
      const numericId = Number(id);
      const animeIds = Number.isFinite(numericId)
        ? [id.toString(), numericId]
        : [id.toString()];
      const q = query(reviewsRef, where("animeId", "in", animeIds), limit(80));
      const applySnapshot = (snapshot: any) => {
        const fetched = snapshot.docs
          .map((doc: any) => ({ id: doc.id, ...doc.data() }))
          .sort((a: any, b: any) => {
            const tA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
            const tB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
            return tB - tA;
          });
        const seenReviewers = new Set<string>();
        setReviews(fetched.filter((review: any) => {
          const reviewer = String(review.userId || review.id);
          if (seenReviewers.has(reviewer)) return false;
          seenReviewers.add(reviewer);
          return true;
        }));
        setReviewsLoading(false);
      };
      const unsubscribe = onSnapshot(q, applySnapshot, async () => {
        try {
          applySnapshot(await getDocs(q));
        } catch {
          setReviewsLoading(false);
        }
      });
      return () => {
        try {
          unsubscribe();
        } catch {
          // Ignore
        }
      };
    } catch {
      setReviewsLoading(false);
    }
  }, [id]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    if (!checkRateLimit(`comment_${currentUser.uid}`, 3000)) {
      toast.warning(
        "Please wait a few seconds before posting another comment!",
      );
      return;
    }

    const cleanText = sanitizeInput(newComment, 2000);
    if (!cleanText) return;
    const isMovie = isMovieFormat(type);
    const resolvedScope: DiscussionScope = isMovie && commentScope === "episode" ? "movie" : commentScope;
    const parsedScopeNumber =
      (resolvedScope === "episode" || resolvedScope === "season") && Number(commentScopeNumber) > 0
        ? Math.floor(Number(commentScopeNumber))
        : null;

    try {
      setPostingComment(true);
      await addDoc(collection(db, "comments"), {
        animeId: id?.toString(),
        animeType: type || "TV",
        scope: resolvedScope,
        scopeNumber: parsedScopeNumber,
        userId: currentUser.uid,
        userName: profileIdentity.displayName,
        userAvatar: profileIdentity.avatarUrl,
        profileHandle: profileIdentity.profileHandle,
        text: cleanText,
        content: cleanText,
        isSpoiler: isCommentSpoiler,
        animeTitle: displayTitle,
        animeImage:
          images?.jpg?.large_image_url || images?.jpg?.image_url || "",
        likes: [],
        dislikes: [],
        reports: [],
        createdAt: serverTimestamp(),
      });
      setNewComment("");
      setCommentScopeNumber("");
      setIsCommentSpoiler(false);
      toast.success("Comment posted successfully!");
    } catch {
      toast.error("Failed to post comment. Try again!");
    } finally {
      setPostingComment(false);
    }
  };

  const handleCommentReaction = async (
    comment: any,
    reaction: "like" | "dislike" | "report",
  ) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const reference = doc(db, "comments", comment.id);
    const liked = (comment.likes || []).includes(currentUser.uid);
    const disliked = (comment.dislikes || []).includes(currentUser.uid);
    try {
      if (reaction === "like") {
        await updateDoc(reference, {
          likes: liked
            ? arrayRemove(currentUser.uid)
            : arrayUnion(currentUser.uid),
          dislikes: arrayRemove(currentUser.uid),
        });
        if (!liked && comment.userId && comment.userId !== currentUser.uid) {
          void setDoc(
            doc(db, "users", comment.userId, "notifications", `like-${comment.id}-${currentUser.uid}`),
            {
              type: "like",
              mediaType: "ANIME",
              recipientId: comment.userId,
              actorId: currentUser.uid,
              actorName: profileIdentity.displayName,
              actorAvatar: profileIdentity.avatarUrl,
              animeId: id?.toString() || "",
              animeTitle: displayTitle,
              commentId: comment.id,
              parentId: comment.parentId || comment.id,
              preview: sanitizeInput(comment.text || comment.content || "", 240),
              read: false,
              createdAt: serverTimestamp(),
            },
            { merge: true },
          ).catch(() => {});
        }
      }
      if (reaction === "dislike")
        {
          const nextDislikeCount = disliked
            ? Math.max(0, (comment.dislikes || []).length - 1)
            : (comment.dislikes || []).length + 1;
          await updateDoc(reference, {
          dislikes: disliked
            ? arrayRemove(currentUser.uid)
            : arrayUnion(currentUser.uid),
          likes: arrayRemove(currentUser.uid),
          });
          if (!disliked && nextDislikeCount >= 10 && comment.userId && comment.userId !== currentUser.uid) {
            void setDoc(doc(db, "users", comment.userId, "notifications", `controversial-${comment.id}`), {
              type: "controversial",
              mediaType: "ANIME",
              recipientId: comment.userId,
              actorId: currentUser.uid,
              actorName: "Anime Helix",
              actorAvatar: "/icon.png",
              animeId: id?.toString() || "",
              animeTitle: displayTitle,
              commentId: comment.id,
              parentId: comment.parentId || comment.id,
              sourceCommentId: comment.id,
              preview: sanitizeInput(comment.text || comment.content || "", 240),
              read: false,
              createdAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      if (reaction === "report") {
        await updateDoc(reference, { reports: arrayUnion(currentUser.uid) });
        toast.info("Report received. Thank you for helping the community.");
      }
    } catch {
      toast.error("Could not update this comment");
    }
  };

  const handlePostReply = async (parent: any) => {
    if (!currentUser || !replyText.trim()) return;
    const cleanReply = sanitizeInput(replyText, 1200);
    if (!cleanReply) return;
    setPostingReply(true);
    try {
      const replyReference = await addDoc(collection(db, "comments"), {
        animeId: id?.toString(),
        parentId: parent.parentId || parent.id,
        userId: currentUser.uid,
        userName: profileIdentity.displayName,
        userAvatar: profileIdentity.avatarUrl,
        profileHandle: profileIdentity.profileHandle,
        text: cleanReply,
        content: cleanReply,
        animeTitle: displayTitle,
        animeImage:
          images?.jpg?.large_image_url || images?.jpg?.image_url || "",
        likes: [],
        dislikes: [],
        reports: [],
        createdAt: serverTimestamp(),
      });
      if (parent.userId && parent.userId !== currentUser.uid) {
        void addDoc(collection(db, "users", parent.userId, "notifications"), {
          type: "reply",
          mediaType: "ANIME",
          recipientId: parent.userId,
          actorId: currentUser.uid,
          actorName: profileIdentity.displayName,
          actorAvatar: profileIdentity.avatarUrl,
          animeId: id?.toString() || "",
          animeTitle: displayTitle,
          commentId: replyReference.id,
          parentId: parent.parentId || parent.id,
          sourceCommentId: parent.id,
          preview: cleanReply.slice(0, 240),
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      setReplyText("");
      setReplyingTo(null);
    } catch {
      toast.error("Reply could not be posted");
    } finally {
      setPostingReply(false);
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewText.trim()) return;
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    if (!checkRateLimit(`review_${currentUser.uid}`, 5000)) {
      toast.warning("Please wait a few seconds before posting another review!");
      return;
    }

    const cleanReview = sanitizeInput(newReviewText, 3000);
    if (!cleanReview) return;

    try {
      setPostingReview(true);
      const reviewPayload = {
        animeId: id?.toString(),
        mediaType: "ANIME",
        userId: currentUser.uid,
        userName: profileIdentity.displayName,
        userAvatar: profileIdentity.avatarUrl,
        profileHandle: profileIdentity.profileHandle,
        rating: Number(newReviewRating),
        text: cleanReview,
        content: cleanReview,
        animeTitle: displayTitle,
        animeImage:
          images?.jpg?.large_image_url || images?.jpg?.image_url || "",
      };
      if (currentUserReview) {
        await updateDoc(doc(db, "reviews", currentUserReview.id), {
          text: cleanReview,
          content: cleanReview,
          rating: Number(newReviewRating),
          updatedAt: serverTimestamp(),
        });
        toast.success("Your review was updated.");
      } else {
        const reviewId = `ANIME_${id}_${currentUser.uid}`;
        await setDoc(doc(db, "reviews", reviewId), {
          ...reviewPayload,
          createdAt: serverTimestamp(),
        });
        loadedReviewDraft.current = reviewId;
        toast.success("Review posted successfully!");
      }
      setReviewEditorOpen(false);
    } catch {
      toast.error("Failed to post review. Try again!");
    } finally {
      setPostingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!currentUser || !window.confirm("Delete this review permanently?")) return;
    try {
      await deleteDoc(doc(db, "reviews", reviewId));
      loadedReviewDraft.current = "";
      setNewReviewText("");
      setNewReviewRating(0);
      setReviewEditorOpen(false);
      toast.info("Review deleted");
    } catch {
      toast.error("The review could not be deleted.");
    }
  };

  const handleDeleteComment = async (entry: any) => {
    if (!currentUser) return;
    const root = !entry.parentId;
    if (!window.confirm(root ? "Delete this comment, every reply below it, and its notifications?" : "Delete this reply?")) return;
    try {
      await deleteCommunityEntryTree(entry, currentUser.uid);
      toast.info(root ? "Comment thread deleted" : "Reply deleted");
    } catch {
      toast.error("The comment could not be deleted.");
    }
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const handleFavouriteToggle = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (isFav) {
      removeFromFavourites(mal_id);
    } else {
      addToFavourites(anime);
    }
  };

  const handleShare = async () => {
    try {
      const genreNames = (genres || [])
        .slice(0, 3)
        .map((genre: any) => genre?.name || genre)
        .filter(Boolean)
        .join(" • ");
      const summary = (synopsis || "").replace(/<[^>]+>/g, "").slice(0, 180);
      const shareData = {
        title: `${displayTitle} | Anime Helix`,
        text: `${displayTitle}${score ? ` • ${score}/10` : ""}${genreNames ? ` • ${genreNames}` : ""}\n${summary}${summary ? "…" : ""}`,
        url: window.location.href,
      };
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(
          `${shareData.text}\n${shareData.url}`,
        );
        toast.success("Anime link copied");
      }
    } catch (error: any) {
      if (error?.name !== "AbortError")
        toast.error("Could not share this anime");
    }
  };

  const cleanSynopsis = useMemo(() => {
    if (!synopsis)
      return "Explore full episode guides, characters, reviews, and stats on Anime Helix.";
    const text = synopsis.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return text.length > 180 ? `${text.slice(0, 177).trimEnd()}...` : text;
  }, [synopsis]);

  const animeStructuredData = useMemo(() => {
    return {
      "@type": type === "Movie" ? "Movie" : "TVSeries",
      "@id": `https://animehelix.web.app/anime/${id}#anime`,
      name: displayTitle,
      alternateName: title_japanese || undefined,
      description: cleanSynopsis,
      image: images?.jpg?.large_image_url || "",
      aggregateRating: score && anime?.scored_by
        ? {
            "@type": "AggregateRating",
            ratingValue: score,
            bestRating: "10",
            worstRating: "1",
            ratingCount: anime.scored_by,
          }
        : undefined,
      genre: genres?.map((g: any) => g?.name || g),
      numberOfEpisodes: totalEpisodes || undefined,
      datePublished: year ? `${year}` : undefined,
      productionCompany: studios?.map((studio: any) => ({
        "@type": "Organization",
        name: studio?.name || studio,
      })),
      url: `https://animehelix.web.app/anime/${id}`,
    };
  }, [
    displayTitle,
    title_japanese,
    cleanSynopsis,
    images,
    score,
    anime?.scored_by,
    genres,
    totalEpisodes,
    year,
    studios,
    id,
    type,
  ]);

  const availableSources = useMemo(() => {
    const sources = new Map<
      string,
      {
        id: string | number;
        site: string;
        url: string;
        color?: string;
        notes?: string;
        language?: string;
      }
    >();
    (externalLinks || [])
      .filter(
        (link: any) =>
          link?.url && link.type === "STREAMING" && !link.isDisabled,
      )
      .forEach((link: any) =>
        sources.set(link.site || link.url, {
          id: link.id || link.url,
          site: link.site || "Official source",
          url: link.url,
          color: link.color,
          notes: link.notes,
          language: link.language,
        }),
      );
    (episodes || [])
      .filter((episode: any) => episode?.url && episode?.site)
      .forEach((episode: any) => {
        if (!sources.has(episode.site))
          sources.set(episode.site, {
            id: episode.site,
            site: episode.site,
            url: episode.url,
          });
      });
    return Array.from(sources.values());
  }, [externalLinks, episodes]);

  if (loading) {
    return (
      <Container aria-busy="true" aria-label="Loading anime details">
        <div className="detail-skeleton">
          <div className="detail-skeleton__poster">
            <Skeleton
              height="100%"
              baseColor="#1b1b20"
              highlightColor="#292930"
              borderRadius={18}
              containerClassName="detail-skeleton__poster-fill"
            />
          </div>
          <div className="detail-skeleton__copy">
            <Skeleton
              width="28%"
              height={20}
              baseColor="#1b1b20"
              highlightColor="#292930"
            />
            <Skeleton
              width="78%"
              height={52}
              baseColor="#1b1b20"
              highlightColor="#292930"
            />
            <Skeleton
              width="48%"
              height={20}
              baseColor="#1b1b20"
              highlightColor="#292930"
            />
            <div className="detail-skeleton__pills">
              <Skeleton
                width={86}
                height={32}
                borderRadius={18}
                baseColor="#1b1b20"
                highlightColor="#292930"
              />
              <Skeleton
                width={106}
                height={32}
                borderRadius={18}
                baseColor="#1b1b20"
                highlightColor="#292930"
              />
              <Skeleton
                width={92}
                height={32}
                borderRadius={18}
                baseColor="#1b1b20"
                highlightColor="#292930"
              />
            </div>
            <Skeleton
              count={4}
              height={15}
              baseColor="#1b1b20"
              highlightColor="#292930"
            />
          </div>
        </div>
      </Container>
    );
  }

  if (loadError || !anime?.mal_id) {
    return (
      <Container>
        <SEO
          title="Anime title unavailable"
          description="This anime detail page could not be found in the current catalogue."
          url={`https://animehelix.web.app/anime/${id}`}
          noIndex
        />
        <div className="min-h-[70vh] flex items-center justify-center px-5">
          <div className="max-w-sm text-center">
            <ProgressiveImage
              src="/lost.jpg"
              alt="Page not found"
              wrapperClassName="w-60 h-60 mx-auto rounded-xl bg-white m-10"
              className="w-full h-full object-contain"
              loading="eager"
            />
            <h1 className="font-montserrat text-2xl font-bold">
              This title is outside the catalogue
            </h1>
            <p className="text-neutral-400 text-sm mt-2">
              This ID may belong to manga, or the anime catalogue may be temporarily unavailable.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <button onClick={handleBack} className="rounded-full bg-[#ffd700] px-5 py-2.5 text-sm font-bold text-black">Go back</button>
              <Link to={`/manga/${id}`} className="inline-flex items-center gap-2 rounded-full border border-[#bd82ff]/40 bg-[#bd82ff]/10 px-5 py-2.5 text-sm font-bold text-[#d7b5ff]"><BookOpen size={15} />Try as manga</Link>
            </div>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container>
      <SEO
        title={`${displayTitle} - Episodes, Characters & Reviews`}
        description={`${displayTitle}: ${cleanSynopsis}`}
        keywords={`${displayTitle}, ${genres?.map((g: any) => g.name || g).join(", ")}, anime episodes, anime characters, anime reviews, Anime Helix`}
        image={images?.jpg?.large_image_url || "/lost.jpg"}
        url={`https://animehelix.web.app/anime/${id}`}
        type={type === "Movie" ? "video.movie" : "video.tv_show"}
        pageType="ItemPage"
        structuredData={animeStructuredData}
        breadcrumbs={[
          { name: "Anime Helix", url: "https://animehelix.web.app/" },
          { name: "Anime library", url: "https://animehelix.web.app/popular" },
          { name: displayTitle, url: `https://animehelix.web.app/anime/${id}` },
        ]}
      />
      <BackgroundImage
        style={{
          backgroundImage: `url(${anime.banner_image || images?.jpg?.large_image_url || ""})`,
        }}
        onClick={() =>
          openLightboxAt(anime.banner_image || images?.jpg?.large_image_url)
        }
        title="Click to view artwork in Gallery"
      >
        <Overlay />
      </BackgroundImage>

      <TopBarWrapper>
        <BackButton onClick={handleBack} aria-label="Go Back">
          <ArrowLeft size={18} />
          <span>Back</span>
        </BackButton>
      </TopBarWrapper>

      <HeroSection>
        <PosterWrapper>
          <Card3D className="w-full rounded-2xl">
            <ProgressiveImage
              src={images?.jpg?.large_image_url}
              alt={displayTitle}
              loading="eager"
              wrapperClassName="w-full aspect-[2/3] rounded-2xl border-2 border-[#ffd700]/45 shadow-2xl"
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => openLightboxAt(images?.jpg?.large_image_url)}
            />
          </Card3D>
          {mergedGalleryImages.length > 0 && (
            <GalleryTriggerBtn
              data-sakuga="pulse"
              onClick={() => openLightboxAt(images?.jpg?.large_image_url)}
            >
              <ImageIcon size={16} />
              <span>Open Gallery ({mergedGalleryImages.length})</span>
            </GalleryTriggerBtn>
          )}
        </PosterWrapper>

        <HeroDetails>
          <Title>{displayTitle}</Title>
          {title_japanese && <JapaneseTitle>{title_japanese}</JapaneseTitle>}

          <BadgesRow>
            {score && (
              <ScoreBadge>
                <Star size={15} fill="#ffd700" color="#ffd700" />
                <span>{score}</span>
              </ScoreBadge>
            )}
            {rank && (
              <Badge>
                <Award size={15} color="#ffd700" />
                <span>Rank #{rank}</span>
              </Badge>
            )}
            {type && (
              <Badge>
                <Tv size={15} color="#ffd700" />
                <span>{type}</span>
              </Badge>
            )}
            {status === "Not yet aired" || status === "Upcoming" ? (
              <Badge>
                <Film size={15} color="#ffd700" />
                <span>Upcoming Release</span>
              </Badge>
            ) : anime.isOngoing ||
              (totalEpisodes !== undefined && totalEpisodes !== null) ? (
              <Badge>
                <Film size={15} color="#ffd700" />
                <span>
                  {isMovieFormat(type)
                    ? "Movie"
                    : anime.isOngoing
                      ? totalEpisodes
                        ? `${totalEpisodes}+ Episodes`
                        : "Currently airing"
                      : `${totalEpisodes} ${Number(totalEpisodes) === 1 ? "Episode" : "Episodes"}`}
                </span>
              </Badge>
            ) : null}
            {year && (
              <Badge>
                <Calendar size={15} color="#ffd700" />
                <span>{year}</span>
              </Badge>
            )}
          </BadgesRow>

          <ActionsRow>
            <ActionButton
              $variant={isFav ? "active" : "default"}
              data-sakuga="impact"
              onClick={(event) => {
                triggerSakugaFromElement(event.currentTarget, "impact", isFav ? "#ffffff" : "#ff5f6d");
                handleFavouriteToggle();
              }}
            >
              <Heart
                size={18}
                fill={isFav ? "#ff4d4d" : "none"}
                color={isFav ? "#ff4d4d" : "#fff"}
              />
              <span>{isFav ? "Favorited" : "Add Favorite"}</span>
            </ActionButton>

            <ActionButton data-sakuga="slash" onClick={handleShare}>
              <Share2 size={18} />
              <span>Share</span>
            </ActionButton>
            <Link
              to={`/franchise/${mal_id}`}
              data-sakuga="pulse"
              className="sakuga-shine inline-flex items-center gap-2 rounded-full bg-white/[0.08] backdrop-blur-md px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/[0.14] hover:text-[#ffd700]"
            >
              <Layers3 size={17} />
              <span>Franchise guide</span>
            </Link>
          </ActionsRow>

          {/* Unified borderless frosted liquid-glass tracker panel */}
          <div
            className="frosted-liquid mt-4 max-w-2xl rounded-3xl p-4 sm:p-5 space-y-4"
            aria-label="Track anime status and progress"
          >
            {!trackedAnime ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-montserrat font-bold text-sm text-white">
                    Track this {isMovieFormat(type) ? "movie" : "series"}
                  </p>
                  <p className="text-xs text-neutral-400">
                    Add to your watchlist to set watching status, log episodes, and view milestones.
                  </p>
                </div>
                <SakugaButton
                  effect="slash"
                  onClick={() => {
                    if (!currentUser) {
                      setAuthModalOpen(true);
                      return;
                    }
                    void updateAnimeStatus(
                      anime,
                      isMovieFormat(type) ? "Completed" : "Plan to Watch",
                    );
                  }}
                  className="px-5 py-2.5 text-xs sm:text-sm flex-shrink-0"
                >
                  <Plus size={16} />
                  <span>Add to Watchlist</span>
                </SakugaButton>
              </div>
            ) : (
              <>
                <StatusStampPicker
                  mediaType="anime"
                  value={currentStatus || ""}
                  allowRemove={Boolean(currentStatus)}
                  onChange={(value) =>
                    void updateAnimeStatus(anime, value === "remove" ? null : value)
                  }
                />

                <div className="h-px w-full bg-white/[0.08]" aria-hidden="true" />
                <div className="space-y-3" aria-label="Your episode progress">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-montserrat font-semibold text-neutral-300">
                      Progress
                    </span>
                    <strong className="font-montserrat font-bold text-white">
                      {isMovieFormat(type)
                        ? detailProgress >= 1
                          ? "Watched"
                          : "Not watched"
                        : `${detailProgress} / ${totalEpisodes || "?"} episodes`}
                    </strong>
                  </div>
                  {totalEpisodes ? (
                    <SakugaSlider
                      value={detailProgress}
                      min={0}
                      max={totalEpisodes}
                      step={1}
                      unitLabel={isMovieFormat(type) ? "movie" : "episodes"}
                      disabled={progressSaving}
                      onChange={setDetailProgress}
                      onCommit={(val) => void saveDetailProgress(val)}
                      ariaLabel={`Episode progress: ${detailProgress} of ${totalEpisodes}`}
                    />
                  ) : (
                    <div
                      className="media-progress__bar is-unknown"
                      aria-label="Episode total is not available"
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <HankoCounter
                        value={detailProgress}
                        min={0}
                        max={totalEpisodes || undefined}
                        step={1}
                        disabled={progressSaving}
                        showJump={!isMovieFormat(type)}
                        onChange={(val) => void saveDetailProgress(val)}
                        ariaLabel="Episode progress"
                      />
                      {progressSaving && (
                        <span className="text-xs text-neutral-400">Saving…</span>
                      )}
                    </div>
                    <button
                      type="button"
                      data-sakuga="pulse"
                      className="helix-roadmap-pill inline-flex items-center gap-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.18] px-3.5 py-2 text-xs font-montserrat font-bold text-white whitespace-nowrap transition-colors cursor-pointer"
                      onClick={() => setRoadmapOpen(true)}
                    >
                      <ListTodo size={15} />
                      <span>Roadmap</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </HeroDetails>
      </HeroSection>

      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 mt-2 relative z-20 overflow-hidden">
        <AnimatedTabs
          layoutId="anime-detail-tabs"
          variant="underline"
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel="Anime details sections"
          tabs={[
            { id: "overview", label: "Overview" },
            {
              id: "episodes",
              label: isMovieFormat(type)
                ? "Movie"
                : `Episodes ${totalEpisodes ? `(${totalEpisodes})` : ""}`,
            },
            { id: "characters", label: "Characters" },
            { id: "staff", label: "Staff" },
            {
              id: "related",
              label: `Related ${relations.length ? `(${relations.length})` : ""}`,
            },
            { id: "discussion", label: "Discussion", count: comments.length },
            { id: "reviews", label: "Reviews", count: reviews.length },
          ]}
        />
      </div>

      <TabContent>
        {activeTab === "overview" && (
          <OverviewContent>
            <SectionTitle>Synopsis</SectionTitle>
            <SynopsisText>
              {synopsis ? (
                (() => {
                  if (synopsis.length <= 450) return synopsis;
                  const sentenceBreak = synopsis.indexOf(". ", 320);
                  const splitAt =
                    sentenceBreak !== -1 && sentenceBreak < 520
                      ? sentenceBreak + 1
                      : synopsis.lastIndexOf(" ", 450);
                  const cutoff = splitAt > 200 ? splitAt : 450;
                  return (
                    <>
                      <span>{showMore ? synopsis.slice(0, cutoff) : `${synopsis.slice(0, cutoff)}…`}</span>
                      <AutoHeight open={showMore}>
                        <span className="block pt-2">{synopsis.slice(cutoff).trimStart()}</span>
                      </AutoHeight>
                      <ReadMoreBtn onClick={() => setShowMore(!showMore)}>
                        {showMore ? "Show Less" : "Read More"}
                      </ReadMoreBtn>
                    </>
                  );
                })()
              ) : (
                "Synopsis not available"
              )}
            </SynopsisText>

            {genres && genres.length > 0 && (
              <GenresWrapper>
                {genres.map((g: any) => (
                  <GenreBadge key={g.mal_id}>{g.name}</GenreBadge>
                ))}
              </GenresWrapper>
            )}

            <InfoGrid>
              {studios?.length > 0 && (
                <InfoCard>
                  <InfoLabel>Studios</InfoLabel>
                  <InfoValue>
                    {studios.map((s: any) => s.name).join(", ")}
                  </InfoValue>
                </InfoCard>
              )}
              {producers?.length > 0 && (
                <InfoCard>
                  <InfoLabel>Producers</InfoLabel>
                  <InfoValue>
                    {producers
                      .slice(0, 3)
                      .map((p: any) => p.name)
                      .join(", ")}
                  </InfoValue>
                </InfoCard>
              )}
              {source && (
                <InfoCard>
                  <InfoLabel>Based on</InfoLabel>
                  <InfoValue>{source}</InfoValue>
                </InfoCard>
              )}
              {duration && (
                <InfoCard>
                  <InfoLabel>Duration</InfoLabel>
                  <InfoValue>{duration}</InfoValue>
                </InfoCard>
              )}
              {status && (
                <InfoCard>
                  <InfoLabel>Status</InfoLabel>
                  <InfoValue>{status}</InfoValue>
                </InfoCard>
              )}
              {anime.aired?.string &&
                anime.aired.string !== "Not Available" && (
                  <InfoCard>
                    <InfoLabel>First aired</InfoLabel>
                    <InfoValue>{anime.aired.string}</InfoValue>
                  </InfoCard>
                )}
            </InfoGrid>

            {(() => {
              const primaryYtId =
                trailer?.youtube_id ||
                trailer?.id ||
                (trailer?.embed_url
                  ? trailer.embed_url.match(
                      /(?:embed\/|v=|\/vi\/|youtu\.be\/|\/v\/)([^?&#]+)/,
                    )?.[1]
                  : null);
              const trailerCandidates = [
                primaryYtId,
                ...(Array.isArray(trailer?.youtube_ids)
                  ? trailer.youtube_ids
                  : []),
              ].filter(
                (candidate, index, values) =>
                  candidate && values.indexOf(candidate) === index,
              );
              const ytId =
                trailerCandidates[
                  Math.min(trailerCandidateIndex, trailerCandidates.length - 1)
                ] || null;
              const cleanEmbedUrl = ytId
                ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
                : "";
              const directWatchUrl = ytId
                ? `https://www.youtube.com/watch?v=${ytId}`
                : "";

              if (!ytId) {
                const trailerSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${displayTitle} official trailer`)}`;
                const officialLink = (externalLinks || []).find(
                  (link: any) =>
                    link?.url && link.type === "INFO" && !link.isDisabled,
                );
                return (
                  <TrailerSection>
                    <SectionTitle>Trailer</SectionTitle>
                    <div className="rounded-2xl border border-white/10 bg-[#18181d] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-montserrat font-bold text-white">
                          No trailer is listed for this series yet.
                        </p>
                        <p className="text-sm text-neutral-400 mt-1">
                          Look for the official upload or open the series
                          website.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={trailerSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-[#ff0033] px-4 py-2 text-xs font-bold text-white"
                        >
                          <Play size={14} fill="currentColor" /> Search YouTube
                        </a>
                        {officialLink && (
                          <a
                            href={officialLink.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white"
                          >
                            <ExternalLink size={14} /> Official site
                          </a>
                        )}
                      </div>
                    </div>
                  </TrailerSection>
                );
              }

              return (
                <TrailerSection>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "0.8rem",
                      flexWrap: "wrap",
                      gap: "0.5rem",
                    }}
                  >
                    <SectionTitle style={{ margin: 0 }}>
                      Official Trailer & Preview
                    </SectionTitle>
                    <div className="flex flex-wrap items-center gap-2">
                      {trailerCandidates.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTrailerCandidateIndex(
                              (current) => (current + 1) % trailerCandidates.length,
                            );
                            setTrailerLoaded(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#ffd700]/50 hover:text-[#ffd700]"
                        >
                          <Play size={12} fill="currentColor" />
                          Try another official preview
                        </button>
                      )}
                      <a
                        href={directWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-300 transition hover:border-red-400/70 hover:bg-red-500/20 hover:text-red-200"
                      >
                        <ExternalLink size={13} />
                        Watch on YouTube
                      </a>
                    </div>
                  </div>

                  {trailerLoaded ? (
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        maxWidth: "800px",
                      }}
                    >
                      <TrailerIframe
                        src={cleanEmbedUrl}
                        title={`${displayTitle} Official Trailer`}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div
                      onClick={() => setTrailerLoaded(true)}
                      className="relative w-full max-w-[800px] aspect-video rounded-2xl overflow-hidden border border-[#ffd700]/40 cursor-pointer group bg-black shadow-2xl flex items-center justify-center"
                      style={{
                        backgroundImage: `url(${anime.banner_image || images?.jpg?.large_image_url || ""})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg`}
                        alt={`${displayTitle} official trailer preview`}
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                        onError={(event) => {
                          const image = event.currentTarget;
                          const fallback = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
                          if (image.src !== fallback) image.src = fallback;
                        }}
                      />
                      <div className="absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-colors" />
                      <div className="relative z-10 flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-[#ffd700] text-black flex items-center justify-center shadow-[0_0_25px_rgba(255,215,0,0.7)] group-hover:scale-110 transition-transform">
                          <Play size={28} fill="#000" className="ml-1" />
                        </div>
                        <span className="font-montserrat font-bold text-sm text-white drop-shadow">
                          Click to Play Official Trailer
                        </span>
                      </div>
                    </div>
                  )}
                </TrailerSection>
              );
            })()}

            {availableSources.length > 0 && (
              <div
                style={{
                  marginTop: "2.5rem",
                  padding: "1.5rem",
                  background: "#1a1a1f",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "1rem",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <h4
                    style={{
                      fontFamily: "Montserrat, sans-serif",
                      fontWeight: 700,
                      color: "#ffd700",
                      fontSize: "1.1rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      margin: 0,
                    }}
                  >
                    <ExternalLink size={18} />
                    <span>Planning to watch?</span>
                  </h4>
                  <span style={{ fontSize: "0.75rem", color: "#888" }}>
                   Providers streaming this series includes
                  </span>
                </div>
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}
                >
                  {availableSources.map((link) => {
                    const brandColor = getPlatformColor(link.site, link.color);
                    return (
                      <a
                        key={link.id || link.url}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.55rem",
                          padding: "0.55rem 0.8rem 0.55rem 1rem",
                          background: `${brandColor}18`,
                          border: `1px solid ${brandColor}80`,
                          borderRadius: "12px",
                          color: brandColor,
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        <ExternalLink size={14} />
                        <span>{link.site}</span>
                        <span
                          style={{
                            color: "#ddd",
                            background: "rgba(0,0,0,.28)",
                            borderRadius: "999px",
                            padding: ".15rem .45rem",
                            fontSize: ".62rem",
                            textTransform: "uppercase",
                            letterSpacing: ".04em",
                          }}
                        >
                          {getStreamTag(link)}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </OverviewContent>
        )}

        {activeTab === "episodes" && (
          <EpisodesView
            episodes={episodes}
            totalEpisodes={totalEpisodes}
            animeTitle={displayTitle}
            animeType={type}
            malId={anime.malId}
            kitsuId={anime.kitsuId}
            fallbackImage={anime.banner_image || images?.jpg?.large_image_url || images?.jpg?.image_url}
          />
        )}

        {activeTab === "characters" && (
          <div>
            {/* Character Search & Filter Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "1.5rem",
                flexWrap: "wrap",
                gap: "1rem",
              }}
            >
              <h3
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 700,
                  color: "#ffd700",
                  fontFamily: "Montserrat, sans-serif",
                }}
              >
                Characters ({characters.length})
              </h3>
              <div
                style={{
                  position: "relative",
                  minWidth: "240px",
                  maxWidth: "340px",
                  width: "100%",
                }}
              >
                <Search
                  size={16}
                  color="#888"
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                />
                <input
                  id="character-search-input"
                  name="characterSearch"
                  type="text"
                  placeholder="Search character or voice actor..."
                  value={charSearch}
                  onChange={(e) => setCharSearch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.55rem 1rem 0.55rem 2.2rem",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "20px",
                    color: "#fff",
                    fontSize: "0.85rem",
                    outline: "none",
                  }}
                />
              </div>
            </div>

            <CharacterGrid>
              {characters
                .filter((char) => {
                  if (!charSearch.trim()) return true;
                  const q = charSearch.toLowerCase();
                  return (
                    char.character?.name?.toLowerCase().includes(q) ||
                    char.role?.toLowerCase().includes(q) ||
                    char.voice_actors?.[0]?.person?.name
                      ?.toLowerCase()
                      .includes(q)
                  );
                })
                .slice(0, charSearch.trim() ? undefined : visibleCharCount)
                .map((char, idx) => (
                  <CharacterCard key={idx} $role={char.role}>
                    <ProgressiveImage
                      src={char.character?.images?.jpg?.image_url}
                      fallbackSrc="/noimage.jpg"
                      alt={char.character?.name}
                      wrapperClassName="anime-character-image"
                      className="w-full h-full object-cover"
                      onClick={() =>
                        openCharGallery(char.character?.images?.jpg?.image_url)
                      }
                      title="Click for character artwork view"
                    />
                    <CharacterInfo>
                      <CharacterName
                        onClick={() =>
                          openCharGallery(
                            char.character?.images?.jpg?.image_url,
                          )
                        }
                        style={{ cursor: "pointer" }}
                      >
                        {char.character?.name}
                      </CharacterName>
                      <CharacterRole $role={char.role}>
                        {char.role}
                      </CharacterRole>
                      {char.voice_actors?.[0] && (
                        <VoiceActorInfo>
                          VA: {char.voice_actors[0].person?.name}
                        </VoiceActorInfo>
                      )}
                    </CharacterInfo>
                  </CharacterCard>
                ))}
            </CharacterGrid>

            {!charSearch.trim() &&
              (visibleCharCount < characters.length || hasMoreChars) && (
                <div style={{ textAlign: "center", marginTop: "2rem" }}>
                  <button
                    onClick={loadMoreCharacters}
                    disabled={loadingMoreChars}
                    style={{
                      background: "#ffd700",
                      color: "#141414",
                      fontWeight: 700,
                      padding: "0.7rem 2rem",
                      borderRadius: "25px",
                      border: "none",
                      cursor: loadingMoreChars ? "not-allowed" : "pointer",
                      fontFamily: "Montserrat, sans-serif",
                      fontSize: "0.85rem",
                      opacity: loadingMoreChars ? 0.7 : 1,
                      transition: "all 0.2s ease",
                    }}
                  >
                    {loadingMoreChars
                      ? "Loading more characters..."
                      : `Load More (${characters.length} shown)`}
                  </button>
                </div>
              )}
          </div>
        )}

        {activeTab === "staff" && (
          <div>
            {/* Staff Search & Filter Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "1.5rem",
                flexWrap: "wrap",
                gap: "1rem",
              }}
            >
              <h3
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 700,
                  color: "#ffd700",
                  fontFamily: "Montserrat, sans-serif",
                }}
              >
                Staff & Production Crew ({staff.length})
              </h3>
              <div
                style={{
                  position: "relative",
                  minWidth: "240px",
                  maxWidth: "340px",
                  width: "100%",
                }}
              >
                <Search
                  size={16}
                  color="#888"
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                />
                <input
                  id="staff-search-input"
                  name="staffSearch"
                  type="text"
                  placeholder="Search staff or director..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.55rem 1rem 0.55rem 2.2rem",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "20px",
                    color: "#fff",
                    fontSize: "0.85rem",
                    outline: "none",
                  }}
                />
              </div>
            </div>

            <StaffGrid>
              {staff
                .filter((st) => {
                  if (!staffSearch.trim()) return true;
                  const q = staffSearch.toLowerCase();
                  return (
                    st.person?.name?.toLowerCase().includes(q) ||
                    st.positions?.some((p: string) =>
                      p.toLowerCase().includes(q),
                    )
                  );
                })
                .slice(0, staffSearch.trim() ? undefined : visibleStaffCount)
                .map((st, idx) => (
                  <StaffCard key={idx}>
                    <StaffImage
                      src={st.person?.images?.jpg?.image_url}
                      alt={st.person?.name}
                      loading="lazy"
                    />
                    <StaffInfo>
                      <StaffName>{st.person?.name}</StaffName>
                      <StaffPositions>
                        {st.positions?.join(", ")}
                      </StaffPositions>
                    </StaffInfo>
                  </StaffCard>
                ))}
            </StaffGrid>

            {!staffSearch.trim() &&
              (visibleStaffCount < staff.length || hasMoreStaff) && (
                <div style={{ textAlign: "center", marginTop: "2rem" }}>
                  <button
                    onClick={loadMoreStaff}
                    disabled={loadingMoreStaff}
                    style={{
                      background: "#ffd700",
                      color: "#141414",
                      fontWeight: 700,
                      padding: "0.7rem 2rem",
                      borderRadius: "25px",
                      border: "none",
                      cursor: loadingMoreStaff ? "not-allowed" : "pointer",
                      fontFamily: "Montserrat, sans-serif",
                      fontSize: "0.85rem",
                      opacity: loadingMoreStaff ? 0.7 : 1,
                      transition: "all 0.2s ease",
                    }}
                  >
                    {loadingMoreStaff
                      ? "Loading more staff..."
                      : `Load More(${staff.length} shown)`}
                  </button>
                </div>
              )}
          </div>
        )}

        {activeTab === "related" && (
          <div>
            {relations.length > 0 ? (
              relations.map((relation, idx) => (
                <RelationGroup key={idx}>
                  <RelationTypeHeader>
                    <BookOpen
                      size={20}
                      color="#ffd700"
                      style={{ marginRight: "0.5rem" }}
                    />
                    <span>{relation.relation}</span>
                    <span className="count">({relation.entry.length})</span>
                  </RelationTypeHeader>

                  <RelationList>
                    {relation.entry.map((entry: any) => {
                      const isManga =
                        entry.type?.toLowerCase() === "manga" ||
                        entry.type?.toLowerCase() === "novel" ||
                        entry.type?.toLowerCase() === "light_novel" ||
                        relation.relation?.toLowerCase().includes("adaptation");
                      const targetUrl = isManga
                        ? `/manga/${entry.mal_id}`
                        : `/anime/${entry.mal_id}`;

                      return (
                        <RelationCard key={entry.mal_id} to={targetUrl}>
                          <RelationCoverWrapper>
                            <img
                              src={entry.image || "/noimage.jpg"}
                              className={entry.image ? undefined : "is-placeholder"}
                              alt={entry.image ? entry.name : `${entry.name} placeholder artwork`}
                              loading="lazy"
                              decoding="async"
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = "/noimage.jpg";
                              }}
                            />
                            <RelationBadge>{relation.relation}</RelationBadge>
                            {entry.score && (
                              <RelationScoreBadge>
                                <Star
                                  size={10}
                                  fill="#ffd700"
                                  color="#ffd700"
                                  style={{
                                    display: "inline",
                                    marginRight: "2px",
                                  }}
                                />
                                {entry.score}
                              </RelationScoreBadge>
                            )}
                          </RelationCoverWrapper>
                          <RelationDetails>
                            <RelationName>{entry.name}</RelationName>
                            <RelationMeta>
                              {entry.type || (isManga ? "Manga" : "Anime")}
                            </RelationMeta>
                          </RelationDetails>
                        </RelationCard>
                      );
                    })}
                  </RelationList>
                </RelationGroup>
              ))
            ) : (
              <EmptyState>No related series found.</EmptyState>
            )}
          </div>
        )}

        {activeTab === "discussion" && (
          <DiscussionContent>
            <SectionTitle>Discussion & Community</SectionTitle>
            <SeriesEngagementBar
              comments={comments}
              reviews={reviews}
              currentUserId={currentUser?.uid}
              scope={communityScope}
              onScopeChange={setCommunityScope}
              activeSection="discussion"
            />

            {currentUser ? (
              <CommentForm onSubmit={handlePostComment} className="liquid-glass">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-neutral-400">Thread topic:</span>
                  {(isMovieFormat(type)
                    ? (["overall", "movie"] as DiscussionScope[])
                    : (["overall", "season", "episode"] as DiscussionScope[])
                  ).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCommentScope(opt)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize border transition-all ${
                        commentScope === opt
                          ? "bg-[#ffd700] text-black border-[#ffd700]"
                          : "bg-white/5 text-neutral-300 border-white/15 hover:border-[#ffd700]/50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  {(commentScope === "episode" || commentScope === "season") &&
                    (() => {
                      const maxEpisode =
                        Number(totalEpisodes) > 0
                          ? Number(totalEpisodes)
                          : Number(anime?.nextAiringEpisode?.episode) > 1
                            ? Number(anime.nextAiringEpisode.episode) - 1
                            : episodes.length > 0
                              ? episodes.length
                              : undefined;
                      const maxVal = commentScope === "season" ? 50 : maxEpisode;
                      return (
                        <input
                          type="number"
                          min={1}
                          max={maxVal}
                          value={commentScopeNumber}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === "") {
                              setCommentScopeNumber("");
                              return;
                            }
                            const num = Math.floor(Number(raw));
                            if (!Number.isFinite(num)) return;
                            setCommentScopeNumber(
                              String(maxVal ? Math.max(1, Math.min(maxVal, num)) : Math.max(1, num)),
                            );
                          }}
                          placeholder={
                            commentScope === "season"
                              ? "Season #"
                              : maxEpisode
                                ? `Ep # (1-${maxEpisode})`
                                : "Ep #"
                          }
                          aria-label={`Optional ${commentScope} number`}
                          className="w-28 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[11px] text-white outline-none focus:border-[#ffd700]"
                        />
                      );
                    })()}
                </div>
                <CommentInput
                  id="anime-comment-input"
                  name="animeComment"
                  placeholder="Share thoughts or paste a GIF/image https:// link to preview it inline..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                {extractInlineMediaUrls(newComment, 4).length > 0 && (
                  <div className={`comment-media-grid ${extractInlineMediaUrls(newComment, 4).length > 1 ? "is-multi" : ""}`} aria-label="Pasted media preview">
                    {extractInlineMediaUrls(newComment, 4).map((mediaUrl) => (
                      <img
                        key={mediaUrl}
                        src={mediaUrl}
                        alt="Attached preview"
                        className="comment-media-preview"
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-neutral-400">
                  Hint: Paste any direct HTTPS image or GIF link (Giphy, Tenor, Imgur, `.gif`, `.webp`) to display it inline without using upload space.
                </p>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "0.75rem",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      fontSize: "0.8rem",
                      color: "#aaa",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isCommentSpoiler}
                      onChange={(e) => setIsCommentSpoiler(e.target.checked)}
                      style={{
                        accentColor: "#ffd700",
                        width: "16px",
                        height: "16px",
                        cursor: "pointer",
                      }}
                    />
                    <span
                      style={{
                        color: isCommentSpoiler ? "#ffd700" : "#aaa",
                        fontWeight: isCommentSpoiler ? 700 : 500,
                      }}
                    >
                      Contains Spoilers (blur for others)
                    </span>
                  </label>
                  <SakugaButton
                    type="submit"
                    disabled={postingComment || !newComment.trim()}
                  >
                    {postingComment ? "Posting..." : "Post Comment"}
                  </SakugaButton>
                </div>
              </CommentForm>
            ) : (
              <SignInPrompt onClick={() => setAuthModalOpen(true)}>
                Reading is open to everyone — sign in only when you want to post, reply, or react!
              </SignInPrompt>
            )}

            <div className="mt-4 mb-2 flex flex-wrap items-center gap-2" aria-label="Filter thread scope">
              {(["all", "overall", "season", "episode", "movie"] as const).map((filterOpt) => (
                <button
                  key={filterOpt}
                  type="button"
                  onClick={() => setCommentScopeFilter(filterOpt)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize border transition-colors ${
                    commentScopeFilter === filterOpt
                      ? "bg-[#ffd700]/20 text-[#ffd700] border-[#ffd700]/60"
                      : "bg-white/[0.04] text-neutral-400 border-white/10 hover:text-white"
                  }`}
                >
                  {filterOpt}
                </button>
              ))}
            </div>

            <CommentsList>
              {commentsLoading ? (
                <LoadingText>Loading comments...</LoadingText>
              ) : comments.length > 0 ? (
                comments
                  .filter((entry) => !entry.parentId)
                  .filter((entry) =>
                    commentScopeFilter === "all"
                      ? true
                      : (String(entry.scope || "overall").toLowerCase() === commentScopeFilter),
                  )
                  .filter((entry) =>
                    communityScope === "mine" && currentUser
                      ? entry.userId === currentUser.uid ||
                        comments.some((r) => r.parentId === entry.id && r.userId === currentUser.uid)
                      : true,
                  )
                  .map((comment) => {
                    const commentIdentity = resolveCommunityIdentity(comment, publicCommunityIdentities);
                    const isSpoiler = comment.isSpoiler;
                    const isRevealed = revealedSpoilers[comment.id];
                    const replies = comments.filter(
                      (entry) => entry.parentId === comment.id,
                    );
                    const liked = Boolean(
                      currentUser &&
                      (comment.likes || []).includes(currentUser.uid),
                    );
                    const disliked = Boolean(
                      currentUser &&
                      (comment.dislikes || []).includes(currentUser.uid),
                    );

                    return (
                      <CommentCard key={comment.id} id={`comment-${comment.id}`}>
                        <UserAvatarSmall
                          to={`/user/${encodeURIComponent(commentIdentity.profileHandle)}`}
                          aria-label={`View ${commentIdentity.displayName}'s profile`}
                        >
                          <span className="font-montserrat text-sm font-bold text-[#ffd700]">
                            {commentIdentity.displayName[0]?.toUpperCase() || "A"}
                          </span>
                          {commentIdentity.avatarUrl && (
                            <img
                              src={commentIdentity.avatarUrl}
                              alt="Avatar"
                              loading="lazy"
                              decoding="async"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                        </UserAvatarSmall>
                        <CommentBody>
                          <CommentHeader>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                              }}
                            >
                              <Link
                                className="author"
                                to={`/user/${encodeURIComponent(commentIdentity.profileHandle)}`}
                              >
                                {commentIdentity.displayName}
                              </Link>
                              <span
                                className="rounded-full border border-[#ffd700]/30 bg-[#ffd700]/10 px-2 py-0.5 text-[10px] font-bold text-[#ffd700]"
                              >
                                {formatCommentScopeLabel(comment)}
                              </span>
                              {isSpoiler && (
                                <span
                                  style={{
                                    fontSize: "0.65rem",
                                    padding: "0.15rem 0.4rem",
                                    borderRadius: "6px",
                                    background: "rgba(255, 77, 77, 0.2)",
                                    color: "#ff6b6b",
                                    border: "1px solid rgba(255, 77, 77, 0.4)",
                                    fontWeight: 700,
                                  }}
                                >
                                  SPOILER
                                </span>
                              )}
                            </div>
                            <span className="date">
                              {formatDateDDMMYYYY(comment.createdAt) || "Recently"}
                            </span>
                          </CommentHeader>

                          {isSpoiler && !isRevealed ? (
                            <div
                              onClick={() =>
                                setRevealedSpoilers((prev) => ({
                                  ...prev,
                                  [comment.id]: true,
                                }))
                              }
                              style={{
                                marginTop: "0.5rem",
                                padding: "0.75rem 1rem",
                                background: "rgba(255, 77, 77, 0.08)",
                                border: "1px dashed rgba(255, 77, 77, 0.4)",
                                borderRadius: "12px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "0.5rem",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "0.8rem",
                                  color: "#ff8888",
                                  fontWeight: 600,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.4rem",
                                }}
                              >
                                <AlertTriangle size={15} />
                                <span>
                                  This comment contains spoilers. Click to
                                  reveal.
                                </span>
                              </span>
                              <Eye size={16} color="#ff8888" />
                            </div>
                          ) : (() => {
                            const rawComment = String(comment.text || comment.content || "");
                            const mediaUrls = extractInlineMediaUrls(rawComment, 4);
                            const visibleText = mediaUrls.length > 0 ? stripInlineMediaUrls(rawComment) : rawComment;
                            return (
                            <div style={{ position: "relative" }}>
                              {visibleText && (
                                <CommentText>
                                  {highlightedCommentText(visibleText, mentionNames)}
                                </CommentText>
                              )}
                              {mediaUrls.length > 0 && (
                                <div className={`comment-media-grid ${mediaUrls.length > 1 ? "is-multi" : ""}`}>
                                  {mediaUrls.map((mediaUrl) => (
                                    <img
                                      key={mediaUrl}
                                      src={mediaUrl}
                                      alt="Attached anime media"
                                      className="comment-media-preview"
                                      loading="lazy"
                                      onError={(event) => {
                                        event.currentTarget.style.display = "none";
                                      }}
                                    />
                                  ))}
                                </div>
                              )}
                              {isSpoiler && (
                                <button
                                  onClick={() =>
                                    setRevealedSpoilers((prev) => ({
                                      ...prev,
                                      [comment.id]: false,
                                    }))
                                  }
                                  className="comment-hide-spoiler"
                                >
                                  <EyeOff size={12} /> Hide Spoiler
                                </button>
                              )}
                            </div>
                            );
                          })()}
                          <div className="comment-actions mt-3 text-[11px]">
                            <button
                              type="button"
                              aria-pressed={liked}
                              onClick={() =>
                                handleCommentReaction(comment, "like")
                              }
                              className={`comment-reaction ${liked ? "is-liked" : ""}`}
                            >
                              <ThumbsUp size={13} />
                              {comment.likes?.length || 0}
                            </button>
                            <button
                              type="button"
                              aria-pressed={disliked}
                              onClick={() =>
                                handleCommentReaction(comment, "dislike")
                              }
                              className={`comment-reaction ${disliked ? "is-disliked" : ""}`}
                            >
                              <ThumbsDown size={13} />
                              {comment.dislikes?.length || 0}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!currentUser) return setAuthModalOpen(true);
                                setReplyingTo(
                                  replyingTo === comment.id ? null : comment.id,
                                );
                                setReplyText(`@${commentIdentity.displayName} `);
                              }}
                              className="comment-action-label"
                            >
                              <Reply size={13} />
                              Reply
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(
                                currentUser &&
                                (comment.reports || []).includes(
                                  currentUser.uid,
                                ),
                              )}
                              onClick={() =>
                                handleCommentReaction(comment, "report")
                              }
                              className="comment-report"
                            >
                              <Flag size={12} />
                              Report
                            </button>
                            {currentUser?.uid === comment.userId && <button type="button" className="comment-delete-action" onClick={() => void handleDeleteComment(comment)}><Trash2 size={12} />Delete thread</button>}
                          </div>

                          {replyingTo === comment.id && (
                            <div className="mt-3 flex gap-2 rounded-xl border border-white/10 bg-black/20 p-2">
                              <input
                                autoFocus
                                value={replyText}
                                maxLength={1200}
                                onChange={(event) =>
                                  setReplyText(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Enter" &&
                                    !event.shiftKey
                                  ) {
                                    event.preventDefault();
                                    void handlePostReply(comment);
                                  }
                                }}
                                placeholder={`Reply to ${commentIdentity.displayName}...`}
                                className="min-w-0 flex-1 bg-transparent px-2 text-xs text-white outline-none placeholder:text-neutral-600"
                              />
                              <button
                                type="button"
                                disabled={postingReply || !replyText.trim()}
                                onClick={() => handlePostReply(comment)}
                                className="grid h-8 w-8 place-items-center rounded-lg bg-[#ffd700] text-black disabled:opacity-40"
                              >
                                <Send size={14} />
                              </button>
                            </div>
                          )}

                          {replies.length > 0 && (
                            <button
                              type="button"
                              className="comment-replies-toggle"
                              aria-expanded={Boolean(expandedReplies[comment.id])}
                              onClick={() => setExpandedReplies((current) => ({ ...current, [comment.id]: !current[comment.id] }))}
                            >
                              <MessageSquare size={13} />
                              {expandedReplies[comment.id] ? "Hide" : "View"} {replies.length} {replies.length === 1 ? "reply" : "replies"}
                              <ChevronRight size={13} className={expandedReplies[comment.id] ? "rotate-90" : ""} />
                            </button>
                          )}

                          {replies.length > 0 && expandedReplies[comment.id] && (
                            <div className="mt-4 space-y-2 border-l border-white/10 pl-3 sm:pl-4">
                              {replies.map((reply) => {
                                const replyIdentity = resolveCommunityIdentity(reply, publicCommunityIdentities);
                                const replyLiked = Boolean(
                                  currentUser &&
                                  (reply.likes || []).includes(currentUser.uid),
                                );
                                return (
                                  <div
                                    key={reply.id}
                                    id={`comment-${reply.id}`}
                                    className="rounded-xl bg-white/[0.035] p-3"
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <Link
                                        to={`/user/${encodeURIComponent(replyIdentity.profileHandle)}`}
                                        className="text-xs font-bold text-white transition-colors hover:text-[#ffd700] truncate"
                                      >
                                        {replyIdentity.displayName}
                                      </Link>
                                      <span className="text-[11px] text-neutral-400 flex-shrink-0 whitespace-nowrap">
                                        {formatDateDDMMYYYY(reply.createdAt) || "Recently"}
                                      </span>
                                    </div>
                                    {(() => {
                                      const rawReply = String(reply.text || reply.content || "");
                                      const replyMedia = extractInlineMediaUrls(rawReply, 4);
                                      const visibleReplyText = replyMedia.length > 0 ? stripInlineMediaUrls(rawReply) : rawReply;
                                      return (
                                        <>
                                          {visibleReplyText && (
                                            <p className="mt-1.5 text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap break-words">
                                              {highlightedCommentText(visibleReplyText, mentionNames)}
                                            </p>
                                          )}
                                          {replyMedia.length > 0 && (
                                            <div className={`comment-media-grid ${replyMedia.length > 1 ? "is-multi" : ""}`}>
                                              {replyMedia.map((mediaUrl) => (
                                                <img
                                                  key={mediaUrl}
                                                  src={mediaUrl}
                                                  alt="Attached anime media"
                                                  className="comment-media-preview"
                                                  loading="lazy"
                                                  onError={(event) => {
                                                    event.currentTarget.style.display = "none";
                                                  }}
                                                />
                                              ))}
                                            </div>
                                          )}
                                        </>
                                      );
                                    })()}
                                    <div className="comment-actions mt-2 text-[10px]">
                                      <button
                                        type="button"
                                        aria-pressed={replyLiked}
                                        onClick={() =>
                                          handleCommentReaction(reply, "like")
                                        }
                                        className={`comment-reaction is-small ${replyLiked ? "is-liked" : ""}`}
                                      >
                                        <ThumbsUp size={11} />
                                        {reply.likes?.length || 0}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReplyingTo(comment.id);
                                          setReplyText(`@${replyIdentity.displayName} `);
                                        }}
                                        className="comment-action-label is-small"
                                      >
                                        Reply
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCommentReaction(reply, "report")
                                        }
                                        className="comment-report is-icon"
                                        aria-label="Report reply"
                                      >
                                        <Flag size={11} />
                                      </button>
                                      {currentUser?.uid === reply.userId && <button type="button" className="comment-delete-action is-small" onClick={() => void handleDeleteComment(reply)}><Trash2 size={11} />Delete</button>}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </CommentBody>
                      </CommentCard>
                    );
                  })
              ) : (
                <EmptyState>No comments yet. Start the discussion!</EmptyState>
              )}
            </CommentsList>
          </DiscussionContent>
        )}

        {activeTab === "reviews" && (
          <ReviewsContent>
            <SectionTitle>User Reviews & Ratings</SectionTitle>
            <SeriesEngagementBar
              comments={comments}
              reviews={reviews}
              currentUserId={currentUser?.uid}
              scope={communityScope}
              onScopeChange={setCommunityScope}
              activeSection="reviews"
            />

            {currentUser ? currentUserReview && !reviewEditorOpen ? (
              <div className="review-edit-window">
                <div><strong>Your review is published</strong><span>Open the editor when you want to update or remove it.</span></div>
                <button type="button" className="review-edit-action" onClick={() => setReviewEditorOpen(true)}>Edit review</button>
              </div>
            ) : (
              <ReviewForm onSubmit={handlePostReview}>
                <ReviewFormHeader>
                  <section className="rating-editor-panel rating-editor-panel--review" aria-labelledby="review-rating-title">
                    <div className="rating-editor-panel__heading">
                      <div><span>{currentUserReview ? "Edit review" : "Rating"}</span><h3 id="review-rating-title">Your score for this anime</h3></div>
                      <p>{currentUserReview ? "Saving updates your existing review. Delete is available only while editing." : "Choose independently from the written review."}</p>
                    </div>
                    <ScoreSlider id="anime-review-score" label="Personal score" value={newReviewRating} onChange={setNewReviewRating} disabled={postingReview} />
                  </section>
                </ReviewFormHeader>
                <ReviewTextArea
                  id="anime-review-textarea"
                  name="animeReview"
                  placeholder="Write your comprehensive anime review..."
                  value={newReviewText}
                  onChange={(e) => setNewReviewText(e.target.value)}
                />
                <div className="review-editor-actions">
                  <SakugaButton type="submit" disabled={postingReview || !newReviewText.trim()}>
                    {postingReview ? "Saving..." : currentUserReview ? "Save review" : "Post review"}
                  </SakugaButton>
                  {currentUserReview && <button type="button" className="review-delete-action" onClick={() => void handleDeleteReview(currentUserReview.id)}><Trash2 size={13} />Delete review</button>}
                  {currentUserReview && <button type="button" className="review-cancel-action" onClick={() => setReviewEditorOpen(false)}>Cancel</button>}
                </div>
              </ReviewForm>
            ) : (
              <SignInPrompt onClick={() => setAuthModalOpen(true)}>
                Sign in to write and publish your anime review!
              </SignInPrompt>
            )}

            <ReviewsList>
              {reviewsLoading ? (
                <LoadingText>Loading reviews...</LoadingText>
              ) : reviews.length > 0 ? (
                reviews
                  .filter((rev) =>
                    communityScope === "mine" && currentUser
                      ? rev.userId === currentUser.uid
                      : true,
                  )
                  .map((rev) => {
                  const reviewIdentity = resolveCommunityIdentity(rev, publicCommunityIdentities);
                   return <ReviewItemCard key={rev.id} id={`review-${rev.id}`}>
                    <ReviewItemHeader>
                      <ReviewIdentity>
                        <ReviewAvatar to={`/user/${encodeURIComponent(reviewIdentity.profileHandle)}`} aria-label={`View ${reviewIdentity.displayName}'s profile`}>
                          <span>{reviewIdentity.displayName[0]?.toUpperCase() || "A"}</span>
                          {reviewIdentity.avatarUrl && <img src={reviewIdentity.avatarUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                        </ReviewAvatar>
                        <ReviewAuthorMeta>
                          <Link className="name" to={`/user/${encodeURIComponent(reviewIdentity.profileHandle)}`}>{reviewIdentity.displayName}</Link>
                          <span className="date">{rev.updatedAt ? `Edited ${formatDateDDMMYYYY(rev.updatedAt)}` : formatDateDDMMYYYY(rev.createdAt) || "Recently"}</span>
                        </ReviewAuthorMeta>
                      </ReviewIdentity>
                      <ReviewScoreBadge>
                        <Star
                          size={12}
                          fill="#ffd700"
                          color="#ffd700"
                          style={{ display: "inline", marginRight: "4px" }}
                        />
                        <span>{rev.rating} / 10</span>
                      </ReviewScoreBadge>
                    </ReviewItemHeader>
                    <ReviewBodyText>{rev.text || rev.content}</ReviewBodyText>
                    {currentUser?.uid === rev.userId && <button type="button" className="review-edit-action" onClick={() => { setReviewEditorOpen(true); window.setTimeout(() => document.getElementById("anime-review-textarea")?.scrollIntoView({ behavior: "smooth", block: "center" }), 40); }}>Edit review</button>}
                  </ReviewItemCard>;
                })
              ) : (
                <EmptyState>No reviews yet. Be the first to review!</EmptyState>
              )}
            </ReviewsList>
          </ReviewsContent>
        )}
      </TabContent>

      <AnimatePresence>
        {lightboxOpen && activeGalleryList.length > 0 && (
          <LightboxOverlay onClick={() => setLightboxOpen(false)}>
            <LightboxContainer onClick={(e) => e.stopPropagation()}>
              <LightboxHeader>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                  }}
                >
                  <LightboxCounter>
                    <ImageIcon
                      size={16}
                      color="#ffd700"
                      style={{ marginRight: "0.4rem" }}
                    />
                    <span>
                      {lightboxIndex + 1} / {activeGalleryList.length}
                    </span>
                    <LightboxTypeBadge>
                      {activeGalleryList[lightboxIndex]?.type || galleryTitle}
                    </LightboxTypeBadge>
                  </LightboxCounter>
                </div>

                <LightboxCloseBtn onClick={() => setLightboxOpen(false)}>
                  <button
                    onClick={() => setLightboxOpen(false)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      background: "rgba(255, 215, 0, 0.15)",
                      border: "1px solid rgba(255, 215, 0, 0.4)",
                      color: "#ffd700",
                      padding: "0.35rem 0.9rem",
                      borderRadius: "20px",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "Montserrat, sans-serif",
                    }}
                  >
                    <X size={24} color="#fff" />
                  </button>
                </LightboxCloseBtn>
              </LightboxHeader>

              <LightboxImageStage>
                {activeGalleryList.length > 1 && (
                  <LightboxNavBtn
                    className="prev"
                    onClick={prevLightboxImage}
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={28} />
                  </LightboxNavBtn>
                )}
                <LightboxMainImage
                  src={activeGalleryList[lightboxIndex]?.url}
                  alt={activeGalleryList[lightboxIndex]?.caption}
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.src = "/lost.jpg";
                  }}
                />
                {activeGalleryList.length > 1 && (
                  <LightboxNavBtn
                    className="next"
                    onClick={nextLightboxImage}
                    aria-label="Next image"
                  >
                    <ChevronRight size={28} />
                  </LightboxNavBtn>
                )}
              </LightboxImageStage>

              <LightboxCaption>
                {activeGalleryList[lightboxIndex]?.caption}
              </LightboxCaption>

              {/* Bottom Thumbnail Strip */}
              {activeGalleryList.length > 1 && (
                <LightboxThumbnails>
                  {activeGalleryList.map((img, idx) => (
                    <LightboxThumbItem
                      key={idx}
                      $active={idx === lightboxIndex}
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                    >
                      <img
                        src={img.url}
                        alt={img.caption || `Thumb ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={(event) => {
                          event.currentTarget.src = "/lost.jpg";
                        }}
                      />
                    </LightboxThumbItem>
                  ))}
                </LightboxThumbnails>
              )}
            </LightboxContainer>
          </LightboxOverlay>
        )}
      </AnimatePresence>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
      <ProgressRoadmapDialog
        item={roadmapOpen ? trackedAnime : null}
        mediaType="anime"
        onClose={() => setRoadmapOpen(false)}
      />
     <div className="anime-detail-footer">
        <Footer />
      </div>
    </Container>
  );
};

// Episodes Batch Component
const EpisodesView: React.FC<{
  episodes: any[];
  totalEpisodes?: number;
  animeTitle?: string;
  animeType?: string;
  malId?: number;
  kitsuId?: string;
  fallbackImage?: string;
}> = ({
  episodes,
  totalEpisodes,
  animeTitle,
  animeType,
  malId,
  kitsuId,
  fallbackImage,
}) => {
  const isMovie = isMovieFormat(animeType);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState(0);
  const [renderLimit, setRenderLimit] = useState(24);
  const [resolvedEpisodes, setResolvedEpisodes] = useState(episodes);
  const [guideLoading, setGuideLoading] = useState(false);
  const [selectedEpisodeNumber, setSelectedEpisodeNumber] = useState<number | string | null>(null);
  const observerRef = useRef<HTMLDivElement>(null);
  const guideTopRef = useRef<HTMLDivElement>(null);

  const batchSize = 50;
  const count = resolvedEpisodes.length;

  useEffect(() => {
    setResolvedEpisodes(episodes);
    setSelectedBatch(0);
    setRenderLimit(24);
  }, [episodes]);

  const moveToBatch = (nextBatch: number, returnToTop = false) => {
    setSelectedBatch(Math.max(0, Math.min(batches.length - 1, nextBatch)));
    if (returnToTop) {
      window.setTimeout(
        () => guideTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        40,
      );
    }
  };

  useEffect(() => {
    if (!animeTitle || count === 0) return;
    let cancelled = false;
    const enrichSelectedRange = async () => {
      setGuideLoading(true);
      try {
        const guide = await getMediaGuidePage({
          mediaType: "ANIME",
          malId,
          kitsuId,
          title: animeTitle,
          page: selectedBatch + 1,
          perPage: batchSize,
          fallbackCount: totalEpisodes,
        });
        if (cancelled || !guide.items?.length) return;
        setResolvedEpisodes((current) => {
          const next = [...current];
          guide.items.forEach((item: any) => {
            const index = Number(item.number) - 1;
            if (index < 0 || index >= next.length) return;
            next[index] = {
              ...next[index],
              ...item,
              mal_id: item.number,
              thumbnail: item.thumbnail || next[index]?.thumbnail,
              summary: item.summary || next[index]?.summary,
              metadataAvailable: Boolean(item.summary || item.thumbnail || item.metadataAvailable),
            };
          });
          return next;
        });
      } finally {
        if (!cancelled) setGuideLoading(false);
      }
    };
    void enrichSelectedRange();
    return () => {
      cancelled = true;
    };
  }, [selectedBatch, animeTitle, malId, kitsuId, totalEpisodes, count]);

  const batches = useMemo(() => {
    if (count <= batchSize) return [];
    const numBatches = Math.ceil(count / batchSize);
    const list: any[] = [];
    for (let i = 0; i < numBatches; i++) {
      const start = i * batchSize + 1;
      const end = Math.min((i + 1) * batchSize, count);
      list.push({ index: i, label: `${start} - ${end}` });
    }
    return list;
  }, [count]);

  // Reset render limit whenever batch or search query changes
  useEffect(() => {
    setRenderLimit(24);
  }, [selectedBatch, searchQuery]);

  const allFilteredEpisodes = useMemo(() => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return resolvedEpisodes.filter(
        (ep) =>
          ep.mal_id.toString() === q ||
          (ep.title && ep.title.toLowerCase().includes(q)),
      );
    }
    if (batches.length === 0) return resolvedEpisodes;
    const startIdx = selectedBatch * batchSize;
    return resolvedEpisodes.slice(startIdx, startIdx + batchSize);
  }, [resolvedEpisodes, searchQuery, selectedBatch, batches.length]);

  const displayedEpisodes = useMemo(() => {
    return allFilteredEpisodes.slice(0, renderLimit);
  }, [allFilteredEpisodes, renderLimit]);

  const selectedEpisodeIndex = useMemo(
    () => allFilteredEpisodes.findIndex((episode) => String(episode.mal_id) === String(selectedEpisodeNumber)),
    [allFilteredEpisodes, selectedEpisodeNumber],
  );
  const selectedEpisode = selectedEpisodeIndex >= 0 ? allFilteredEpisodes[selectedEpisodeIndex] : null;

  // Progressive Infinite Scroll Observer
  useEffect(() => {
    const el = observerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          renderLimit < allFilteredEpisodes.length
        ) {
          setRenderLimit((prev) =>
            Math.min(prev + 24, allFilteredEpisodes.length),
          );
        }
      },
      { rootMargin: "250px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [renderLimit, allFilteredEpisodes.length]);

  return (
    <EpisodesContent>
      <EpisodesHeaderRow ref={guideTopRef}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <SectionTitle style={{ margin: 0 }}>
            {isMovie ? "Movie" : `Episodes (${totalEpisodes || episodes.length})`}
          </SectionTitle>

          {batches.length > 1 && !searchQuery.trim() && (
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <AppDropdown
                ariaLabel="Jump to episode range"
                className="w-44"
                value={String(selectedBatch)}
                onChange={(value) => moveToBatch(Number(value))}
                options={batches.map((batch) => ({
                  value: String(batch.index),
                  label: `Episodes ${batch.label}`,
                }))}
              />
            </div>
          )}
        </div>

        <EpisodeSearchWrapper>
          <Search
            size={16}
            color="#888"
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <EpisodeSearchInput
            type="text"
            placeholder="Search episode # or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </EpisodeSearchWrapper>
      </EpisodesHeaderRow>

      {batches.length > 0 && !searchQuery.trim() && (
        <TapePullStrip ariaLabel="Episode ranges">
          {batches.map((b) => (
            <BatchButton
              key={b.index}
              $active={selectedBatch === b.index}
              onClick={() => moveToBatch(b.index)}
            >
              {b.label}
            </BatchButton>
          ))}
        </TapePullStrip>
      )}

      {displayedEpisodes.length > 0 ? (
        <>
          <EpisodeGrid>
            {displayedEpisodes.map((episode) => {
              const episodeImage = episode.thumbnail || fallbackImage;
              return (
              <EpisodeCard
                key={episode.mal_id}
                role="button"
                tabIndex={0}
                aria-label={`Open details for episode ${episode.mal_id}`}
                onClick={() => setSelectedEpisodeNumber(episode.mal_id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedEpisodeNumber(episode.mal_id);
                  }
                }}
              >
                <EpisodeMediaWrapper
                >
                  {episodeImage ? (
                    <ProgressiveImage
                      src={episodeImage}
                      alt={episode.title}
                      wrapperClassName="w-full h-full bg-[#09090e]"
                      className={`w-full h-full object-cover md:object-contain ${episode.thumbnail ? "" : "opacity-55 scale-105"}`}
                    />
                  ) : (
                    <EpisodePlaceholder>
                      <Film size={28} color="#ffd700" />
                    </EpisodePlaceholder>
                  )}
                  <EpisodeBadge>{isMovie ? "MOVIE" : `EP ${episode.mal_id}`}</EpisodeBadge>
                  {episode.url && (
                    <EpisodePlayBtn
                      href={episode.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`Open Episode ${episode.mal_id} on ${episode.site || "the official source"}`}
                    >
                      <Play size={15} fill="#fff" color="#fff" />
                    </EpisodePlayBtn>
                  )}
                </EpisodeMediaWrapper>
                <EpisodeInfo>
                  <EpisodeTitleRow>
                    <EpisodeTitle>
                      {episode.title || `Episode ${episode.mal_id}`}
                    </EpisodeTitle>
                    {episode.site && (
                      <EpisodeSiteBadge>{episode.site}</EpisodeSiteBadge>
                    )}
                  </EpisodeTitleRow>
                  <EpisodeSummaryText>
                    {episode.summary ||
                      (episode.aired
                        ? `${isMovie ? "Released" : "Aired"}: ${formatDateDDMMYYYY(episode.aired)} • ${isMovie ? "Movie" : `Episode ${episode.mal_id}`}`
                        : isMovie
                          ? "Feature film entry."
                          : `Episode ${episode.mal_id} of the series.`)}
                  </EpisodeSummaryText>
                </EpisodeInfo>
              </EpisodeCard>
              );
            })}
          </EpisodeGrid>

          {batches.length > 1 && !searchQuery.trim() && (
            <EpisodeBottomPager aria-label="Episode range navigation">
              <button
                type="button"
                disabled={selectedBatch === 0}
                onClick={() => moveToBatch(selectedBatch - 1, true)}
              >
                <ChevronLeft size={15} /> Previous range
              </button>
              <span>
                Episodes {batches[selectedBatch]?.label || ""}
                <small>Range {selectedBatch + 1} of {batches.length}</small>
              </span>
              <button
                type="button"
                disabled={selectedBatch >= batches.length - 1}
                onClick={() => moveToBatch(selectedBatch + 1, true)}
              >
                Next range <ChevronRight size={15} />
              </button>
            </EpisodeBottomPager>
          )}
        </>
      ) : (
        <EmptyState>
          <Film
            size={36}
            color="#ffd700"
            style={{ margin: "0 auto 0.75rem", opacity: 0.8 }}
          />
          <p
            style={{
              color: "white",
              fontWeight: 700,
              fontSize: "1.05rem",
              marginBottom: "0.25rem",
            }}
          >
            {searchQuery.trim()
              ? "No episodes match your search query."
              : "Upcoming Anime Release"}
          </p>
          <p style={{ color: "#888", fontSize: "0.85rem" }}>
            {searchQuery.trim()
              ? "Try searching for a different episode number or title."
              : "Official episode listings and streams will appear once the anime begins broadcasting."}
          </p>
        </EmptyState>
      )}
      <MediaEntryDialog
        entry={selectedEpisode ? {
          ...selectedEpisode,
          number: selectedEpisode.mal_id,
          thumbnail: selectedEpisode.thumbnail || fallbackImage,
          externalUrl: selectedEpisode.url || null,
        } : null}
        kind={isMovie ? "movie" : "episode"}
        seriesTitle={animeTitle || (isMovie ? "Movie details" : "Episode guide")}
        fallbackImage={fallbackImage}
        loading={guideLoading && !selectedEpisode?.metadataAvailable}
        onClose={() => setSelectedEpisodeNumber(null)}
        hasPrevious={selectedEpisodeIndex > 0}
        hasNext={selectedEpisodeIndex >= 0 && selectedEpisodeIndex < allFilteredEpisodes.length - 1}
        onPrevious={() => {
          if (selectedEpisodeIndex > 0) setSelectedEpisodeNumber(allFilteredEpisodes[selectedEpisodeIndex - 1].mal_id);
        }}
        onNext={() => {
          if (selectedEpisodeIndex >= 0 && selectedEpisodeIndex < allFilteredEpisodes.length - 1) {
            setSelectedEpisodeNumber(allFilteredEpisodes[selectedEpisodeIndex + 1].mal_id);
          }
        }}
      />
    </EpisodesContent>
  );
};

// Styled Components
const Container = styled.div`
  min-height: 100vh;
  background: #09090d;
  color: white;
  position: relative;
  padding-bottom: 4rem;
`;

const TopBarWrapper = styled.div`
  position: relative;
  z-index: 40;
  max-width: 1200px;
  margin: 0 auto;
  padding: 5.25rem 2rem 0.75rem;
  display: flex;
  align-items: center;

  @media (max-width: 768px) {
    padding: 4.5rem 1rem 0.5rem;
  }
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(255, 255, 255, .08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #dfded8;
  padding: 0.5rem 1.1rem;
  border-radius: 25px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition: all 0.2s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.6);

  &:hover {
    border-color: #ffd700;
    background: rgba(255, 215, 0, .16);
    color: #ffd700;
  }

  @media (max-width: 768px) {
    padding: 0.4rem 0.85rem;
    font-size: 0.75rem;
  }
`;

const BackgroundImage = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 700px;
  background-size: cover;
  background-position: center top;
  z-index: 0;
  opacity: 0.52;
  filter: none;
  cursor: pointer;
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 0.85) 62%,
    rgba(0, 0, 0, 0) 100%
  );
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 0.85) 62%,
    rgba(0, 0, 0, 0) 100%
  );

  @media (max-width: 768px) {
    display: block;
    height: 780px;
    opacity: 0.36;
    filter: none;
    background-position: center top;
    background-size: cover;
    background-repeat: no-repeat;
  }
`;

const Overlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(9, 9, 13, 0.35) 0%,
    rgba(9, 9, 13, 0.72) 60%,
    #09090d 100%
  );
`;

const HeroSection = styled.div`
  position: relative;
  z-index: 30;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.5rem 2rem 2rem;
  display: flex;
  gap: 3rem;
  align-items: flex-start;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.5rem;
    padding: 0.5rem 1rem 1.5rem;
  }
`;

const PosterWrapper = styled.div`
  width: 260px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;

  @media (max-width: 768px) {
    width: 180px;
  }
`;

const PosterImage = styled.img`
  width: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  border-radius: 16px;
  border: 2px solid rgba(255, 215, 0, 0.4);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8);
  cursor: pointer;
  transition: transform 0.3s ease;

  &:hover {
    transform: scale(1.03);
  }
`;

const GalleryTriggerBtn = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.65rem 1rem;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05));
  backdrop-filter: blur(22px) saturate(200%);
  -webkit-backdrop-filter: blur(22px) saturate(200%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 8px 20px rgba(0, 0, 0, 0.3);
  color: #ffd700;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    background: #ffd700;
    color: #141414;
  }
`;

const HeroDetails = styled.div`
  flex: 1;
  min-width: 0;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const Title = styled.h1`
  font-family: "Staatliches", cursive;
  font-size: clamp(1.8rem, 4.2vw, 3.5rem);
  letter-spacing: 0.02em;
  color: white;
  margin: 0;
  line-height: 1.08;
  overflow-wrap: anywhere;
  text-shadow: 0 4px 15px rgba(0, 0, 0, 0.8);
`;

const JapaneseTitle = styled.h2`
  font-family: "Noto Sans JP", sans-serif;
  font-size: clamp(0.95rem, 1.5vw, 1.1rem);
  color: #a0a0a0;
  font-weight: 400;
  margin: 0;
  overflow-wrap: anywhere;
`;

const BadgesRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  align-items: center;

  @media (max-width: 768px) {
    justify-content: center;
  }
`;

const ScoreBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: rgba(255, 215, 0, 0.16);
  backdrop-filter: blur(18px) saturate(180%);
  -webkit-backdrop-filter: blur(18px) saturate(180%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
  color: #ffd700;
  padding: 0.35rem 0.85rem;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.82rem;
`;

const Badge = styled.div`
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(18px) saturate(180%);
  -webkit-backdrop-filter: blur(18px) saturate(180%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  color: #ececf4;
  padding: 0.35rem 0.85rem;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 600;
  font-size: 0.82rem;
`;

const ActionsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
  margin-top: 0.5rem;

  @media (max-width: 768px) {
    justify-content: center;
  }
`;

const ActionButton = styled.button<{ $variant?: string }>`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1.35rem;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
  border: none;
  backdrop-filter: blur(22px) saturate(200%);
  -webkit-backdrop-filter: blur(22px) saturate(200%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 20px rgba(0, 0, 0, 0.26);
  background: ${({ $variant }) =>
    $variant === "active"
      ? "rgba(255, 77, 77, 0.22)"
      : $variant === "success"
        ? "rgba(39, 174, 96, 0.22)"
        : "linear-gradient(145deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.05))"};
  color: ${({ $variant }) =>
    $variant === "active"
      ? "#ff6b6b"
      : $variant === "success"
        ? "#4ade80"
        : "white"};

  &:hover {
    transform: translateY(-2px);
    background: rgba(255, 215, 0, 0.22);
    color: #ffd700;
  }
`;

const StatusDropdown = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  background: #141416;
  border: 1px solid rgba(255, 215, 0, 0.5);
  border-radius: 12px;
  padding: 0.5rem;
  min-width: 190px;
  z-index: 1000;
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.95);
  backdrop-filter: blur(16px);
`;

const StatusOption = styled.button<{ $active?: boolean }>`
  width: 100%;
  text-align: left;
  padding: 0.55rem 0.9rem;
  background: ${({ $active }) =>
    $active ? "rgba(255, 215, 0, 0.2)" : "transparent"};
  color: ${({ $active }) => ($active ? "#ffd700" : "#d0d0d0")};
  border: none;
  border-radius: 8px;
  font-family: "Montserrat", sans-serif;
  font-weight: 600;
  font-size: 0.82rem;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 215, 0, 0.15);
    color: #ffd700;
  }

  &.remove {
    color: #ff4d4d;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    margin-top: 0.4rem;
    padding-top: 0.6rem;

    &:hover {
      background: rgba(255, 77, 77, 0.15);
      color: #ff6b6b;
    }
  }
`;

const TabsBar = styled.div`
  position: relative;
  z-index: 10;
  max-width: 1200px;
  margin: 1.5rem auto 0;
  padding: 0 1rem;
  display: flex;
  gap: 0.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const TabButton = styled.button<{ $active: boolean }>`
  background: transparent;
  border: none;
  border-bottom: 2px solid
    ${({ $active }) => ($active ? "#ffd700" : "transparent")};
  color: ${({ $active }) => ($active ? "#ffd700" : "rgba(255, 255, 255, 0.6)")};
  padding: 0.8rem 1.4rem;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;

  > span {
    display: inline-grid;
    min-width: 1.35rem;
    height: 1.35rem;
    place-items: center;
    border: 1px solid ${({ $active }) => ($active ? "rgba(255, 215, 0, 0.55)" : "rgba(255, 255, 255, 0.14)")};
    border-radius: 999px;
    background: ${({ $active }) => ($active ? "rgba(255, 215, 0, 0.13)" : "rgba(255, 255, 255, 0.055)")};
    color: ${({ $active }) => ($active ? "#ffd700" : "rgba(255, 255, 255, 0.72)")};
    padding: 0 0.35rem;
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1;
  }

  &:hover {
    color: #ffd700;
  }
`;

const TabContent = styled.div`
  position: relative;
  z-index: 10;
  max-width: 1200px;
  margin: 1.5rem auto 0;
  padding: 0 1rem;
`;

const OverviewContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
`;

const SectionTitle = styled.h3`
  font-family: "Montserrat", sans-serif;
  color: #ffd700;
  font-size: 1.3rem;
  font-weight: 700;
  margin-bottom: 0.8rem;
`;

const SynopsisText = styled.div`
  font-family: "Inter", sans-serif;
  color: #d0d0d0;
  line-height: 1.7;
  font-size: 1rem;
`;

const ReadMoreBtn = styled.button`
  background: none;
  border: none;
  color: #ffd700;
  font-weight: 700;
  cursor: pointer;
  margin-left: 0.5rem;
`;

const GenresWrapper = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
`;

const GenreBadge = styled.span`
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(18px) saturate(180%);
  -webkit-backdrop-filter: blur(18px) saturate(180%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  color: #ffd700;
  padding: 0.35rem 0.9rem;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 600;
  font-size: 0.8rem;
`;

const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.8rem;
`;

const InfoCard = styled.div`
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(22px) saturate(190%);
  -webkit-backdrop-filter: blur(22px) saturate(190%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 8px 22px rgba(0, 0, 0, 0.22);
  padding: 0.95rem;
  border-radius: 16px;
`;

const InfoLabel = styled.div`
  font-family: "Montserrat", sans-serif;
  font-size: 0.75rem;
  color: #888;
  text-transform: uppercase;
  font-weight: 700;
`;

const InfoValue = styled.div`
  font-family: "Montserrat", sans-serif;
  font-size: 0.95rem;
  color: white;
  font-weight: 700;
  margin-top: 0.3rem;
`;

const TrailerSection = styled.div``;

const TrailerIframe = styled.iframe`
  width: 100%;
  max-width: 800px;
  aspect-ratio: 16 / 9;
  height: auto;
  border-radius: 16px;
  border: 2px solid rgba(255, 215, 0, 0.3);
`;

const EpisodesContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const EpisodesHeaderRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
`;

const EpisodeSearchWrapper = styled.div`
  position: relative;
  width: 280px;
`;

const EpisodeSearchInput = styled.input`
  width: 100%;
  padding: 0.6rem 1rem 0.6rem 2.4rem;
  background: #1e1e20;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 20px;
  color: white;
  font-size: 0.85rem;
  outline: none;

  &:focus {
    border-color: #ffd700;
  }
`;

const BatchContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
`;

const BatchButton = styled.button<{ $active: boolean }>`
  background: ${({ $active }) =>
    $active ? "var(--helix-active-accent, #ffd700)" : "rgba(255, 255, 255, 0.07)"};
  color: ${({ $active }) => ($active ? "#141414" : "#e4e4ec")};
  border: none;
  padding: 0.45rem 0.95rem;
  border-radius: 9999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.78rem;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: transform 0.16s ease, background-color 0.16s ease;

  &:hover {
    transform: translateY(-1px);
  }
`;

const EpisodeBottomPager = styled.nav`
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(130px, 1fr) minmax(0, auto);
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem;
  border: none;
  border-radius: 18px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(24px) saturate(200%);
  -webkit-backdrop-filter: blur(24px) saturate(200%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 10px 26px rgba(0, 0, 0, 0.24);

  button {
    display: inline-flex;
    min-height: 38px;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    border: 1px solid rgba(255, 215, 0, 0.34);
    border-radius: 999px;
    background: rgba(255, 215, 0, 0.09);
    color: #ffe052;
    padding: 0.55rem 0.9rem;
    font-size: 0.75rem;
    font-weight: 800;
  }

  button:disabled {
    border-color: rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.025);
    color: #62626a;
    cursor: default;
  }

  > span {
    display: grid;
    gap: 0.15rem;
    color: #fff;
    text-align: center;
    font-family: "Montserrat", sans-serif;
    font-size: 0.78rem;
    font-weight: 700;
  }

  small {
    color: #777780;
    font-size: 0.62rem;
    font-weight: 600;
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr 1fr;

    > span {
      grid-column: 1 / -1;
      grid-row: 1;
    }

    button { width: 100%; padding-inline: 0.6rem; }
  }
`;

const EpisodeGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const EpisodeCard = styled.div`
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(22px) saturate(195%);
  -webkit-backdrop-filter: blur(22px) saturate(195%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 12px 28px rgba(0, 0, 0, 0.26);
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 18px 36px rgba(0, 0, 0, 0.36);
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 215, 0, 0.45);
    outline-offset: 3px;
  }
`;

const EpisodeMediaWrapper = styled.div`
  position: relative;
  aspect-ratio: 16 / 9;
  background: #0a0a0c;
  cursor: pointer;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  img.is-placeholder {
    object-fit: contain;
  }
`;

const EpisodePlaceholder = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const EpisodeBadge = styled.span`
  position: absolute;
  top: 10px;
  left: 10px;
  background: rgba(12, 12, 18, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #ffd700;
  padding: 0.22rem 0.62rem;
  border-radius: 999px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.72rem;
  letter-spacing: 0.02em;
`;

const EpisodePlayBtn = styled.a`
  position: absolute;
  bottom: 10px;
  right: 10px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #e50914;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  transition: transform 0.2s ease;

  &:hover {
    transform: scale(1.1);
  }
`;

const EpisodeInfo = styled.div`
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex: 1;
`;

const EpisodeTitleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const EpisodeTitle = styled.h4`
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  color: white;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EpisodeSiteBadge = styled.span`
  font-size: 0.7rem;
  font-weight: 700;
  color: #ffd700;
  text-transform: uppercase;
`;

const EpisodeSummaryText = styled.p`
  font-family: "Inter", sans-serif;
  font-size: 0.8rem;
  color: #a0a0a0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CharacterGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const CharacterCard = styled.div<{ $role?: string }>`
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(22px) saturate(195%);
  -webkit-backdrop-filter: blur(22px) saturate(195%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 26px rgba(0, 0, 0, 0.24);
  border-radius: 18px;
  padding: 0.85rem;
  display: flex;
  gap: 1.1rem;
  align-items: center;
  transition: transform 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 16px 32px rgba(0, 0, 0, 0.32);
  }

  .anime-character-image {
    width: 105px;
    height: 140px;
    flex: 0 0 auto;
    border-radius: 12px;
    cursor: pointer;
  }
`;

const CharacterInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const CharacterName = styled.div`
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  color: white;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CharacterRole = styled.div<{ $role?: string }>`
  font-size: 0.8rem;
  color: ${({ $role }) =>
    $role === "MAIN"
      ? "#ffd700"
      : $role === "SUPPORTING"
        ? "#54a0ff"
        : "#c58cff"};
  margin-top: 0.2rem;
`;

const VoiceActorInfo = styled.div`
  font-size: 0.75rem;
  color: #888;
  margin-top: 0.3rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StaffGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1rem;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const StaffCard = styled.div`
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(22px) saturate(195%);
  -webkit-backdrop-filter: blur(22px) saturate(195%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 24px rgba(0, 0, 0, 0.24);
  border-radius: 18px;
  padding: 0.85rem;
  display: flex;
  gap: 1rem;
  align-items: center;
`;

const StaffImage = styled.img`
  width: 55px;
  height: 55px;
  border-radius: 50%;
  object-fit: cover;
`;

const StaffInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const StaffName = styled.div`
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
  color: white;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StaffPositions = styled.div`
  font-size: 0.75rem;
  color: #888;
  margin-top: 0.2rem;
`;

const RelationGroup = styled.div`
  margin-bottom: 2.5rem;
`;

const RelationTypeHeader = styled.div`
  display: flex;
  align-items: center;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 1.1rem;
  color: #ffd700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 1rem;

  .count {
    color: #888;
    font-size: 0.9rem;
    margin-left: 0.4rem;
  }
`;

const RelationList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 1rem;
`;

const RelationCard = styled(Link)`
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(22px) saturate(195%);
  -webkit-backdrop-filter: blur(22px) saturate(195%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 26px rgba(0, 0, 0, 0.26);
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
  text-decoration: none;

  &:hover {
    transform: translateY(-6px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 18px 36px rgba(0, 0, 0, 0.38);
  }
`;

const RelationCoverWrapper = styled.div`
  position: relative;
  aspect-ratio: 2 / 3;
  width: 100%;
  background: #121214;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .no-image {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #555;
    font-size: 0.8rem;
  }
`;

const RelationBadge = styled.span`
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(0, 0, 0, 0.85);
  border: 1px solid rgba(255, 215, 0, 0.6);
  color: #ffd700;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.7rem;
  text-transform: uppercase;
`;

const RelationScoreBadge = styled.span`
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.85);
  border: 1px solid rgba(255, 215, 0, 0.4);
  color: #ffd700;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 700;
`;

const RelationDetails = styled.div`
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
  justify-content: space-between;
`;

const RelationName = styled.div`
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  color: white;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.2;
`;

const RelationMeta = styled.div`
  font-size: 0.75rem;
  font-weight: 700;
  color: #ffd700;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 3rem 1rem;
  color: #777;
  font-size: 0.9rem;
`;

const LoadingText = styled.div`
  text-align: center;
  padding: 2rem;
  color: #ffd700;
`;

const DiscussionContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
  max-width: 100%;
`;

const CommentForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.035));
  backdrop-filter: blur(26px) saturate(200%);
  -webkit-backdrop-filter: blur(26px) saturate(200%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 12px 30px rgba(0, 0, 0, 0.26);
  padding: 1.25rem;
  border-radius: 20px;
`;

const CommentInput = styled.textarea`
  width: 100%;
  min-height: 112px;
  resize: vertical;
  background: rgba(255, 255, 255, 0.06);
  border: none;
  border-radius: 14px;
  color: white;
  padding: 0.85rem 1rem;
  font-size: 0.9rem;
  line-height: 1.55;
  white-space: pre-wrap;
  outline: none;

  &:focus {
    background: rgba(255, 255, 255, 0.1);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--helix-active-accent, #ffd700) 40%, transparent);
  }
`;

const CommentSubmitButton = styled.button`
  align-self: flex-start;
  background: linear-gradient(135deg, #ffd700 0%, #ffea00 100%);
  color: #141414;
  border: none;
  padding: 0.6rem 1.4rem;
  border-radius: 20px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const SignInPrompt = styled.div`
  padding: 1.2rem;
  text-align: center;
  background: linear-gradient(145deg, rgba(255, 215, 0, 0.14), rgba(255, 255, 255, 0.04));
  backdrop-filter: blur(22px) saturate(190%);
  -webkit-backdrop-filter: blur(22px) saturate(190%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  border-radius: 18px;
  color: #ffd700;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
`;

const CommentsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const CommentCard = styled.div`
  display: flex;
  gap: 1rem;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
  backdrop-filter: blur(24px) saturate(195%);
  -webkit-backdrop-filter: blur(24px) saturate(195%);
  border: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 26px rgba(0, 0, 0, 0.22);
  padding: 1.1rem;
  border-radius: 18px;
`;

const UserAvatarSmall = styled(Link)`
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #222;
  border: 1px solid rgba(255, 215, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  transition: border-color 160ms ease, transform 160ms ease;

  &:hover,
  &:focus-visible {
    border-color: #ffd700;
    transform: translateY(-1px);
    outline: none;
  }

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const CommentBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
  min-width: 0;
`;

const CommentHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;

  .author {
    font-family: "Montserrat", sans-serif;
    font-weight: 700;
    font-size: 0.85rem;
    color: white;
    cursor: pointer;
    transition: color 160ms ease;

    &:hover,
    &:focus-visible {
      color: #ffd700;
      outline: none;
    }
  }

  .date {
    font-size: 0.75rem;
    color: #8a8a96;
    white-space: nowrap;
    flex-shrink: 0;
  }

`;

const CommentText = styled.p`
  font-family: "Inter", sans-serif;
  font-size: 0.9rem;
  color: #d0d0d0;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

const ReviewsContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
  max-width: 100%;
`;

const ReviewForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 1.2rem;
  border-radius: 12px;
`;

const ReviewFormHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  .rating-label {
    font-family: "Montserrat", sans-serif;
    font-weight: 700;
    font-size: 0.85rem;
    color: #d0d0d0;
  }
`;

const RatingSelectWrapper = styled.div``;

const RatingSelect = styled.select`
  padding: 0.4rem 0.8rem;
  background: #252525;
  border: 1px solid rgba(255, 215, 0, 0.4);
  border-radius: 8px;
  color: #ffd700;
  font-weight: 700;
  font-size: 0.85rem;
  outline: none;
`;

const ReviewTextArea = styled.textarea`
  width: 100%;
  min-height: 100px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: white;
  padding: 0.8rem;
  font-size: 0.9rem;
  outline: none;

  &:focus {
    border-color: #ffd700;
  }
`;

const ReviewSubmitButton = styled.button`
  align-self: flex-start;
  background: linear-gradient(135deg, #ffd700 0%, #ffea00 100%);
  color: #141414;
  border: none;
  padding: 0.6rem 1.4rem;
  border-radius: 20px;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const ReviewsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ReviewItemCard = styled.div`
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 1rem;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const ReviewItemHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const ReviewIdentity = styled.div`
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.7rem;
`;

const ReviewAvatar = styled(Link)`
  position: relative;
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  flex: 0 0 2.5rem;
  overflow: hidden;
  place-items: center;
  border: 1px solid rgba(255, 215, 0, 0.4);
  border-radius: 0.75rem;
  background: rgba(255, 215, 0, 0.08);
  color: #ffd700;
  font-family: "Montserrat", sans-serif;
  font-size: 0.85rem;
  font-weight: 700;

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const ReviewAuthorMeta = styled.div`
  display: flex;
  flex-direction: column;

  .name {
    font-family: "Montserrat", sans-serif;
    font-weight: 700;
    font-size: 0.85rem;
    color: white;
    cursor: pointer;
    transition: color 160ms ease;

    &:hover,
    &:focus-visible {
      color: #ffd700;
      outline: none;
    }
  }

  .date {
    font-size: 0.7rem;
    color: #666;
  }

`;

const ReviewScoreBadge = styled.div`
  display: flex;
  align-items: center;
  background: rgba(255, 215, 0, 0.2);
  border: 1px solid rgba(255, 215, 0, 0.4);
  color: #ffd700;
  padding: 0.2rem 0.6rem;
  border-radius: 20px;
  font-weight: 700;
  font-size: 0.8rem;
`;

const ReviewBodyText = styled.p`
  font-family: "Inter", sans-serif;
  font-size: 0.9rem;
  color: #d0d0d0;
  line-height: 1.5;
`;

const LightboxOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.96);
  backdrop-filter: blur(20px);
  display: flex;
  flex-direction: column;
  padding: 5rem 1.5rem 1.5rem;
`;

const LightboxContainer = styled.div`
  position: relative;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const LightboxHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 0.5rem;
`;

const LightboxCounter = styled.div`
  display: flex;
  align-items: center;
  font-family: "Montserrat", sans-serif;
  font-weight: 700;
  font-size: 0.9rem;
`;

const LightboxTypeBadge = styled.span`
  background: rgba(255, 215, 0, 0.15);
  border: 1px solid rgba(255, 215, 0, 0.3);
  color: #ffd700;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-size: 0.7rem;
  margin-left: 0.5rem;
  text-transform: uppercase;
`;

const LightboxCloseBtn = styled.button`
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.2rem;
`;

const LightboxImageStage = styled.div`
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
`;

const LightboxMainImage = styled.img`
  max-width: 90vw;
  max-height: calc(75vh - 120px);
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8);
`;

const LightboxNavBtn = styled.button`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 215, 0, 0.4);
  color: #ffd700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;

  &.prev {
    left: 10px;
  }

  &.next {
    right: 10px;
  }
`;

const LightboxCaption = styled.div`
  text-align: center;
  padding: 0.5rem 0 0.25rem;
  font-family: "Montserrat", sans-serif;
  font-weight: 600;
  font-size: 0.9rem;
  color: #e0e0e0;
`;

const LightboxThumbnails = styled.div`
  display: flex;
  gap: 0.6rem;
  overflow-x: auto;
  padding: 0.6rem 0.2rem;
  max-width: 100%;
  justify-content: flex-start;
  margin-top: auto;

  &::-webkit-scrollbar {
    height: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background: #ffd700;
    border-radius: 3px;
  }
  &::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
  }
`;

const LightboxThumbItem = styled.button<{ $active: boolean }>`
  width: 50px;
  height: 50px;
  flex-shrink: 0;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid
    ${({ $active }) => ($active ? "#ffd700" : "rgba(255, 255, 255, 0.2)")};
  background: #111;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s ease;
  opacity: ${({ $active }) => ($active ? 1 : 0.55)};

  &:hover {
    opacity: 1;
    border-color: #ffd700;
    transform: scale(1.06);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export default AnimeItem;
