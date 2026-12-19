import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useGlobalContext } from "../context/global";
import AnimeCard from "./AnimeCard";
import SEO from "./SEO";
import Footer from "./Footer";
import { ArrowLeft, RefreshCw, Calendar, Compass, Clock } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import CatalogGenreFilter, { filterCatalogByGenre } from "./CatalogGenreFilter";
import StatefulButton from "./ui/StatefulButton";
import SakugaButton from "./ui/SakugaButton";
import SpotlightCard from "./ui/SpotlightCard";
import AnimateIcon from "./ui/AnimateIcon";

export const Upcoming: React.FC = () => {
  const [genre, setGenre] = React.useState("ALL");
  const [loadingMore, setLoadingMore] = React.useState(false);
  const {
    upcomingAnime,
    upcomingPage,
    hasMoreUpcoming,
    getUpcomingAnime,
    loading,
  } = useGlobalContext();
  const visibleAnime = React.useMemo(
    () => filterCatalogByGenre(upcomingAnime, genre),
    [genre, upcomingAnime],
  );
  const [countdownLabel, setCountdownLabel] = React.useState("");

  React.useEffect(() => {
    const computeNextSeason = () => {
      const now = new Date();
      const month = now.getMonth();
      const year = now.getFullYear();
      const nextQuarterStartMonth =
        month < 3 ? 3 : month < 6 ? 6 : month < 9 ? 9 : 0;
      const nextYear = nextQuarterStartMonth === 0 ? year + 1 : year;
      const target = new Date(nextYear, nextQuarterStartMonth, 1);
      const diffDays = Math.max(
        0,
        Math.ceil((target.getTime() - now.getTime()) / 86_400_000),
      );
      const seasonName =
        nextQuarterStartMonth === 3
          ? "Spring"
          : nextQuarterStartMonth === 6
            ? "Summer"
            : nextQuarterStartMonth === 9
              ? "Autumn"
              : "Winter";
      setCountdownLabel(`${diffDays} days until ${seasonName} ${nextYear}`);
    };
    computeNextSeason();
    const timer = window.setInterval(computeNextSeason, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (upcomingAnime.length === 0) {
      getUpcomingAnime(1);
    }
  }, [getUpcomingAnime, upcomingAnime.length]);

  const handleLoadMore = async () => {
    if (!loading && !loadingMore && hasMoreUpcoming) {
      setLoadingMore(true);
      try {
        await getUpcomingAnime(upcomingPage + 1);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white font-sans flex flex-col">
      <SEO
        title="Most Anticipated Upcoming Anime & New Seasons"
        description="Discover upcoming anime releases, new seasonal broadcasts, and highly anticipated movies across all genres on Anime Helix."
        keywords="upcoming anime, new anime seasons, upcoming anime movies, anime release schedule, Anime Helix"
        url="https://animehelix.web.app/upcoming"
        pageType="CollectionPage"
        structuredData={{
          "@type": "ItemList",
          "@id": "https://animehelix.web.app/upcoming#anime-list",
          name: "Upcoming anime releases",
          numberOfItems: visibleAnime.length,
          itemListElement: visibleAnime.slice(0, 50).map((anime, index) => ({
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
        {/* Clean Header (stripped AI-slop eyebrow, glow box & redundant count border) */}
        <div className="rounded-2xl bg-white/[0.04] px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {countdownLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd700]/14 px-2.5 py-0.5 text-[11px] font-montserrat font-semibold text-[#ffd700]">
                  <AnimateIcon animation="clock" animateOnMount><Clock size={12} /></AnimateIcon>
                  {countdownLabel}
                </span>
              )}
              <span className="text-xs text-neutral-400 tabular-nums">
                {upcomingAnime.length} announced
              </span>
            </div>
            <h1 className="font-montserrat font-extrabold text-2xl sm:text-3xl text-white tracking-tight leading-tight">
              Upcoming Anime
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400">
              Announced seasons, premieres, and films before episode one airs.
            </p>
          </div>
          <div className="catalog-page-tools relative z-10">
            <CatalogGenreFilter
              items={upcomingAnime}
              value={genre}
              onChange={setGenre}
            />
          </div>
        </div>

        {/* Grid */}
        {loading && !upcomingAnime.length ? (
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
        ) : upcomingAnime.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6">
              {visibleAnime.map((anime: any, idx: number) => (
                <AnimeCard
                  key={`upcoming-${anime.mal_id}-${idx}`}
                  anime={anime}
                />
              ))}
            </div>
            {!visibleAnime.length && (
              <div className="catalog-filter-empty">
                No {genre} titles are loaded yet. Choose another genre.
              </div>
            )}

            {hasMoreUpcoming && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <StatefulButton
                  onClick={() => void handleLoadMore()}
                  state={loading || loadingMore ? "loading" : "idle"}
                  loadingLabel="Loading..."
                  className="bg-[#ffd700] hover:bg-[#ffe14a] text-black px-8 py-3.5 text-sm shadow-xl"
                >
                  <RefreshCw size={15} />
                  <span>Load more ({visibleAnime.length})</span>
                </StatefulButton>
              </div>
            )}
          </>
        ) : (
          <SpotlightCard className="mx-auto max-w-md rounded-3xl border border-white/10 bg-[#0f0f15]/90 px-6 py-14 text-center space-y-3">
            <Compass size={38} className="mx-auto text-[#ffd700]/70" />
            <p className="font-montserrat font-bold text-base text-white">
              No upcoming anime listed yet
            </p>
            <p className="text-xs text-neutral-400">
              Check back soon for the next seasonal announcement feed.
            </p>
          </SpotlightCard>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Upcoming;
