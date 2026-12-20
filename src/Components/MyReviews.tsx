import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SEO from "./SEO";
import { db } from "../firebase/config";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
} from "firebase/firestore";
import { AlertCircle, BookOpen, MessageCircle, Star, LogIn, ExternalLink, RefreshCw, Tv, Pencil } from "lucide-react";
import AuthModal from "./AuthModal";
import ProgressiveImage from "./ProgressiveImage";
import Footer from "./Footer";
import RaijinSpinner from "./ui/RaijinSpinner";
import SignedOutGate from "./ui/SignedOutGate";
import { formatDateDDMMYYYY } from "../utils/dateFormat";

const reviewMedia = (review: any) => {
  const isManga = review.mediaType === "MANGA" || Boolean(review.mangaId);
  const mediaId = String((isManga ? review.mangaId : review.animeId) || review.mediaId || "");
  return {
    isManga,
    title: review.mangaTitle || review.animeTitle || review.title || (isManga ? "Manga details" : "Anime details"),
    image: review.mangaImage || review.animeImage || "",
    route: isManga ? `/manga/${mediaId}` : `/anime/${mediaId}`,
  };
};

export const MyReviews: React.FC = () => {
  const { currentUser } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!currentUser) {
      setReviews([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");
      const q = query(collection(db, "reviews"), where("userId", "==", currentUser.uid));

      const applySnapshot = (snapshot: any) => {
        const fetched = snapshot.docs.map((d: any) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => {
          const left = a.createdAt?.toMillis?.() || a.createdAt?.toDate?.()?.getTime?.() || 0;
          const right = b.createdAt?.toMillis?.() || b.createdAt?.toDate?.()?.getTime?.() || 0;
          return right - left;
        });
        setReviews(fetched);
        setLoadError("");
        setLoading(false);
      };

      const unsubscribe = onSnapshot(
        q,
        applySnapshot,
        async () => {
          try {
            applySnapshot(await getDocs(q));
          } catch {
            setLoadError("Your saved reviews could not be loaded. Check your connection and try again.");
            setLoading(false);
          }
        }
      );

      return () => unsubscribe();
    } catch {
      setLoading(false);
    }
  }, [currentUser, reloadKey]);

  const animeReviews = reviews.filter((review) => !reviewMedia(review).isManga);
  const mangaReviews = reviews.filter((review) => reviewMedia(review).isManga);

  const renderSection = (mediaType: "anime" | "manga", entries: any[]) => (
    <section className="community-history-section">
      <header>
        <div>{mediaType === "manga" ? <BookOpen size={21} /> : <Tv size={21} />}<div><span>{mediaType} activity</span><h2>{mediaType === "manga" ? "Manga reviews" : "Anime reviews"}</h2></div></div>
        <b>{entries.length}</b>
      </header>
      {entries.length ? <div className="space-y-4">
        {entries.map((rev) => {
          const media = reviewMedia(rev);
          const reviewRoute = `${media.route}?tab=reviews&editReview=${encodeURIComponent(rev.id)}#review-${encodeURIComponent(rev.id)}`;
          return <article key={rev.id} className="p-5 bg-neutral-900/60 border border-white/10 hover:border-[#ffd700]/30 rounded-2xl flex flex-col sm:flex-row gap-5 items-start justify-between transition-all">
            <div className="flex gap-4 items-start flex-1 min-w-0">
              {media.image && <ProgressiveImage src={media.image} alt={`${media.title} cover`} wrapperClassName="w-16 h-24 rounded-xl border border-white/10 flex-shrink-0" className="h-full w-full object-cover" />}
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <Link to={reviewRoute} className="font-montserrat font-bold text-base text-white hover:text-[#ffd700] transition-colors flex items-center gap-1"><span>{media.title}</span><ExternalLink size={14} /></Link>
                  <div className="flex items-center gap-1 bg-[#ffd700]/20 border border-[#ffd700]/40 text-[#ffd700] px-2.5 py-0.5 rounded-full text-xs font-bold font-montserrat"><Star size={12} fill="#ffd700" /><span>{rev.rating} / 10</span></div>
                </div>
                <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">{rev.text || rev.content}</p>
                <p className="text-[11px] text-neutral-500">Reviewed on: {formatDateDDMMYYYY(rev.createdAt) || "Recently"}</p>
              </div>
            </div>
            <Link to={reviewRoute} className="p-2.5 bg-[#ffd700]/10 hover:bg-[#ffd700] text-[#ffd700] hover:text-black rounded-xl border border-[#ffd700]/20 text-xs font-bold flex items-center gap-1.5 transition-colors self-end sm:self-start flex-shrink-0"><Pencil size={14} /><span>Edit</span></Link>
          </article>;
        })}
      </div> : <p className="community-history-section__empty">No {mediaType} reviews yet.</p>}
    </section>
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <SEO
          title="My Reviews - Anime & Manga Ratings"
          description="View and manage your written anime and manga ratings and reviews on Anime Helix."
          keywords="my anime reviews, manga reviews, anime ratings, Anime Helix"
          url="https://animehelix.web.app/my-reviews"
          noIndex
        />
        <SignedOutGate
          icon={<MessageCircle size={28} />}
          title="My Reviews"
          description="Revisit, edit, or jump directly to every anime and manga rating and written review you have shared."
          ctaLabel="Sign In to Access Reviews"
          onSignIn={() => setAuthModalOpen(true)}
          features={[
            {
              icon: <Star size={14} />,
              title: "Ratings Archive",
              description: "Browse all your scored anime and manga critiques in one view.",
            },
            {
              icon: <Pencil size={14} />,
              title: "Quick Updates",
              description: "Jump to any series review tab to refine or update scores.",
            },
            {
              icon: <BookOpen size={14} />,
              title: "Anime & Manga Split",
              description: "Organized cleanly by series format with poster artwork.",
            },
          ]}
        />
        <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col"><main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-12 space-y-6 sm:space-y-8 w-full flex-1">
      <SEO
        title="My Reviews - Anime & Manga Ratings"
        description="View and manage your written anime and manga ratings and reviews on Anime Helix."
        keywords="my anime reviews, manga reviews, anime ratings, Anime Helix"
        url="https://animehelix.web.app/my-reviews"
        noIndex
      />
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3 flex-wrap">
          <MessageCircle size={30} className="text-[#ffd700]" />
          <h1 className="text-2xl sm:text-3xl font-bold font-montserrat text-white">
            My Reviews
          </h1>
          <span className="text-xs font-bold text-neutral-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">{reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}</span>
        </div>
      </div>

      {loadError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] px-5 py-12 text-center">
          <AlertCircle size={24} className="text-[#ffd700]" />
          <p className="max-w-md text-sm text-neutral-300">{loadError}</p>
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="inline-flex items-center gap-2 rounded-full bg-[#ffd700] px-4 py-2 text-xs font-bold text-black"><RefreshCw size={14} />Retry</button>
        </div>
      ) : loading ? (
        <div className="py-20 text-center text-[#ffd700] font-montserrat font-bold flex items-center justify-center gap-2">
          <RaijinSpinner size={20} />
          <span>Loading reviews...</span>
        </div>
      ) : reviews.length > 0 ? (
        <div className="space-y-8">{renderSection("anime", animeReviews)}{renderSection("manga", mangaReviews)}</div>
      ) : (
        <div className="text-center py-20 bg-neutral-900/40 rounded-2xl border border-white/5 space-y-2">
          <p className="font-montserrat font-bold text-lg text-white">
            You haven't written any reviews yet
          </p>
          <p className="text-xs text-neutral-400">
            Visit an anime or manga details page and share your thoughts in Reviews!
          </p>
        </div>
      )}
    </main><Footer /></div>
  );
};

export default MyReviews;
