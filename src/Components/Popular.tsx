import React, { memo, useEffect } from "react";
import { Link } from "react-router-dom";
import { useGlobalContext } from "../context/global";
import AnimeCard from "./AnimeCard";
import SEO from "./SEO";
import { RefreshCw, Search, ArrowLeft, Home, Flame } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import CatalogGenreFilter, { filterCatalogByGenre } from "./CatalogGenreFilter";
import StatefulButton from "./ui/StatefulButton";
import Footer from "./Footer";
import SpotlightCard from "./ui/SpotlightCard";
import SakugaButton from "./ui/SakugaButton";
import AnimateIcon from "./ui/AnimateIcon";

interface PopularProps {
  rendered?: "popular" | "search" | string;
  popularAnime?: any[];
}

export const Popular: React.FC<PopularProps> = ({ rendered = "popular", popularAnime }) => {
  const [genre, setGenre] = React.useState("ALL");
  const [loadingMore, setLoadingMore] = React.useState(false);
  const {
    popularAnime: contextPopularAnime,
    popularPage,
    hasMorePopular,
    getPopularAnime,
    loading,
  } = useGlobalContext();

  const safePopularAnime = popularAnime || contextPopularAnime || [];
  const visibleAnime = React.useMemo(() => rendered === "search" ? safePopularAnime : filterCatalogByGenre(safePopularAnime, genre), [genre, rendered, safePopularAnime]);

  useEffect(() => {
    if (rendered !== "search" && contextPopularAnime.length === 0) getPopularAnime(1);
  }, [rendered, contextPopularAnime.length, getPopularAnime]);

  // Manual button click pagination only (locked against automatic scroll reloads)
  const handleLoadMore = async () => {
    if (!loading && !loadingMore && hasMorePopular) {
      setLoadingMore(true);
      try {
        await getPopularAnime(popularPage + 1);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  if (loading && !safePopularAnime.length) {
    return (
      <div className="flex flex-col items-center min-h-screen py-8 px-4">
        <div className="w-full max-w-7xl px-2 sm:px-4 mb-8 space-y-6">
          <div className="liquid-glass rounded-2xl p-4 sm:p-6">
            <Skeleton height={32} width={220} baseColor="#12121a" highlightColor="#1f1f2b" borderRadius={10} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="p-3 bg-[#101016]/90 rounded-xl h-80 border border-white/[0.07]"
              >
                <Skeleton
                  height={200}
                  borderRadius={8}
                  baseColor="#12121a"
                  highlightColor="#1f1f2b"
                />
                <Skeleton
                  width="80%"
                  height={18}
                  baseColor="#12121a"
                  highlightColor="#1f1f2b"
                  className="mt-3 mb-1.5"
                />
                <Skeleton
                  width="40%"
                  height={14}
                  baseColor="#12121a"
                  highlightColor="#1f1f2b"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!safePopularAnime.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] py-16 px-4">
        <SpotlightCard className="text-center py-14 px-6 bg-[#0f0f15]/95 rounded-3xl border border-white/10 space-y-4 max-w-md w-full shadow-2xl">
          <Search size={44} className="mx-auto text-[#ffd700]/70" />
          <h3 className="font-montserrat font-bold text-lg text-white">
            {rendered === "search" ? "No Matching Anime Found" : "No Anime Available"}
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            {rendered === "search"
              ? "We couldn't find any results matching your search. Try different keywords or browse trending anime."
              : "No anime titles are currently loaded. Return to home or explore genres."}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <SakugaButton
              variant="ghost"
              effect="pulse"
              onClick={() => window.history.back()}
              className="text-xs px-4 py-2"
            >
              <ArrowLeft size={13} />
              <span>Go Back</span>
            </SakugaButton>
            <Link
              to="/"
              data-sakuga="slash"
              className="sakuga-shine inline-flex items-center gap-1.5 bg-[#ffd700] text-black font-montserrat font-bold text-xs px-5 py-2.5 rounded-full transition-transform hover:scale-105 shadow-md"
            >
              <Home size={13} />
              <span>Return Home</span>
            </Link>
          </div>
        </SpotlightCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col"><main className="flex flex-col items-center py-8 px-4 flex-1">
      <SEO
        title={rendered === "search" ? "Search Anime Results" : "Top Rated & Most Popular Anime of All Time"}
        description="Explore the highest-rated and most popular anime series and movies across all genres. Filter, search, and discover timeless masterpieces on Anime Helix."
        keywords="popular anime, top rated anime, best anime of all time, all genres, anime catalog, Anime Helix"
        url="https://animehelix.web.app/popular"
        pageType="CollectionPage"
        structuredData={{
          "@type": "ItemList",
          "@id": "https://animehelix.web.app/popular#anime-list",
          name: "Top rated and popular anime",
          numberOfItems: visibleAnime.length,
          itemListElement: visibleAnime.slice(0, 50).map((anime, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: anime.title_english || anime.title,
            url: `https://animehelix.web.app/anime/${anime.mal_id}`,
          })),
        }}
      />
      {safePopularAnime.length > 0 && (
        <div className="w-full max-w-7xl px-2 sm:px-4 mb-8 min-w-0">
          {rendered !== "search" && (
            <Link to="/" className="md:hidden helix-back-btn mb-3">
              <ArrowLeft size={16} />
              <span>Back</span>
            </Link>
          )}
          <div
            className={`${
              rendered === "search" ? "liquid-glass" : "popular-ember-banner"
            } rounded-2xl px-5 sm:px-7 py-5 mb-6 flex items-center justify-between flex-wrap gap-4 shadow-2xl`}
          >
            <div className="relative z-10 min-w-0 flex items-center gap-4">
              <span
                className={`grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl border ${
                  rendered === "search"
                    ? "border-[#ffd700]/40 bg-[#ffd700]/15 text-[#ffd700]"
                    : "border-orange-500/50 bg-gradient-to-br from-red-600/35 to-amber-500/20 text-orange-300"
                }`}
              >
                {rendered === "search" ? <AnimateIcon animation="wiggle" animateOnMount><Search size={20} /></AnimateIcon> : <AnimateIcon animation="flame" animateOnMount><Flame size={22} /></AnimateIcon>}
              </span>
              <div className="min-w-0">
                <span
                  className={`block text-[11px] font-montserrat font-extrabold uppercase tracking-[0.14em] ${
                    rendered === "search" ? "text-[#ffd700]" : "text-orange-400"
                  }`}
                >
                  {rendered === "search" ? "Live Search" : "All-Time Blazing Charts"}
                </span>
                <h1 className="font-staatliches font-bold text-3xl sm:text-4xl text-white tracking-wider leading-tight">
                  {rendered === "search" ? "Search Results" : "Popular Anime"}
                </h1>
                {rendered !== "search" && (
                  <p className="text-xs text-neutral-300 mt-0.5">
                    The highest-rated and most watched series holding the spotlight.
                  </p>
                )}
              </div>
            </div>
            {rendered !== "search" && (
              <div className="catalog-page-tools relative z-10">
                <span className="catalog-count">{safePopularAnime.length} Titles Loaded</span>
                <CatalogGenreFilter items={safePopularAnime} value={genre} onChange={setGenre} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {visibleAnime.map((anime, index) => (
              <AnimeCard anime={anime} key={`popular-${anime.mal_id}-${index}`} />
            ))}
          </div>
          {!visibleAnime.length && <div className="catalog-filter-empty">No {genre} titles are loaded yet. Choose another genre.</div>}

          {rendered !== "search" && hasMorePopular && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <StatefulButton
                  onClick={() => void handleLoadMore()}
                  state={loading || loadingMore ? "loading" : "idle"}
                  loadingLabel="Loading..."
                  className="bg-[#ffd700] hover:bg-[#ffe14a] text-black px-8 py-3.5 text-sm shadow-xl"
                >
                  <RefreshCw size={15} />
                  <span>Load more ({safePopularAnime.length})</span>
                </StatefulButton>
              </div>
          )}
        </div>
      )}
    </main>{rendered !== "search" && <Footer />}</div>
  );
};

export default memo(Popular);
