import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useGlobalContext } from "../context/global";
import AnimeCard from "./AnimeCard";
import SEO from "./SEO";
import Footer from "./Footer";
import { ArrowLeft, RefreshCw, Radio, TrendingUp, Compass } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import CatalogGenreFilter, { filterCatalogByGenre } from "./CatalogGenreFilter";
import SakugaButton from "./ui/SakugaButton";
import SpotlightCard from "./ui/SpotlightCard";
import StatefulButton from "./ui/StatefulButton";
import AnimateIcon from "./ui/AnimateIcon";

interface TrendingProps {
  mode?: "trending" | "airing";
}

export const Trending: React.FC<TrendingProps> = ({ mode = "trending" }) => {
  const [genre, setGenre] = React.useState("ALL");
  const [loadingMore, setLoadingMore] = React.useState(false);
  const {
    trendingAnime,
    trendingPage,
    hasMoreTrending,
    getTrendingAnime,
    airingAnime,
    airingPage,
    hasMoreAiring,
    getAiringAnime,
    loading,
  } = useGlobalContext();
  const isAiring = mode === "airing";
  const items = isAiring ? airingAnime : trendingAnime;
  const page = isAiring ? airingPage : trendingPage;
  const hasMore = isAiring ? hasMoreAiring : hasMoreTrending;
  const fetchPage = isAiring ? getAiringAnime : getTrendingAnime;
  const visibleItems = React.useMemo(() => filterCatalogByGenre(items, genre), [genre, items]);

  useEffect(() => {
    if (items.length === 0) {
      fetchPage(1);
    }
  }, [fetchPage, items.length]);

  const handleLoadMore = async () => {
    if (!loading && !loadingMore && hasMore) {
      setLoadingMore(true);
      try {
        await fetchPage(page + 1);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white font-sans flex flex-col">
      <SEO
        title={isAiring ? "Currently Airing Anime This Season" : "Trending Anime Right Now"}
        description={isAiring ? "Keep up with anime currently broadcasting this season." : "Explore anime gaining momentum across the community right now."}
        keywords="airing anime, trending anime, current anime season, weekly anime episodes, Anime Helix"
        url={`https://animehelix.web.app/${isAiring ? "airing" : "trending"}`}
        pageType="CollectionPage"
        structuredData={{
          "@type": "ItemList",
          "@id": `https://animehelix.web.app/${isAiring ? "airing" : "trending"}#anime-list`,
          name: isAiring ? "Currently airing anime" : "Trending anime",
          numberOfItems: visibleItems.length,
          itemListElement: visibleItems.slice(0, 50).map((anime, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: anime.title_english || anime.title,
            url: `https://animehelix.web.app/anime/${anime.mal_id}`,
          })),
        }}
      />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-12 flex flex-col gap-6 sm:gap-8 flex-1 w-full min-w-0">
        <Link to="/" className="md:hidden helix-back-btn">
          <ArrowLeft size={16} />
          <span>Back</span>
        </Link>
        {/* Header */}
        <div className="liquid-glass rounded-2xl px-4 sm:px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="min-w-0 flex items-center gap-3">
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-[#ffd700]/35 bg-[#ffd700]/12 text-[#ffd700]">
              {isAiring ? <AnimateIcon animation="pop" animateOnMount><Radio size={18} /></AnimateIcon> : <AnimateIcon animation="flame" animateOnMount><TrendingUp size={18} /></AnimateIcon>}
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-montserrat font-bold uppercase tracking-[0.14em] text-[#ffd700]/80">
                {isAiring ? "On Air Now" : "Rising Charts"}
              </span>
              <h1 className="font-staatliches font-bold text-2xl sm:text-3xl text-white tracking-wider leading-tight">
                {isAiring ? "Currently Airing" : "Trending Anime"}
              </h1>
            </div>
          </div>
          <div className="catalog-page-tools"><span className="catalog-count">{items.length} Titles Loaded</span><CatalogGenreFilter items={items} value={genre} onChange={setGenre} /></div>
        </div>

        {/* Grid */}
        {loading && !items.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="h-80 bg-[#101016]/90 rounded-xl p-3 border border-white/[0.07]"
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
                  className="mt-3"
                />
              </div>
            ))}
          </div>
        ) : items.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6">
              {visibleItems.map((anime: any, idx: number) => (
                <AnimeCard key={`${mode}-${anime.mal_id}-${idx}`} anime={anime} />
              ))}
            </div>
            {!visibleItems.length && <div className="catalog-filter-empty">No {genre} titles are loaded yet. Choose another genre.</div>}

            {hasMore && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <StatefulButton
                  onClick={() => void handleLoadMore()}
                  state={loading || loadingMore ? "loading" : "idle"}
                  loadingLabel="Loading..."
                  className="bg-[#ffd700] hover:bg-[#ffe14a] text-black px-8 py-3.5 text-sm shadow-xl"
                >
                  <RefreshCw size={15} />
                  <span>Load more ({items.length})</span>
                </StatefulButton>
              </div>
            )}
          </>
        ) : (
          <SpotlightCard className="mx-auto max-w-md rounded-3xl border border-white/10 bg-[#0f0f15]/90 px-6 py-14 text-center space-y-3">
            <Compass size={38} className="mx-auto text-[#ffd700]/70" />
            <p className="font-montserrat font-bold text-base text-white">
              No {isAiring ? "airing" : "trending"} anime right now
            </p>
            <p className="text-xs text-neutral-400">
              Try again shortly while the seasonal feed refreshes.
            </p>
          </SpotlightCard>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Trending;
