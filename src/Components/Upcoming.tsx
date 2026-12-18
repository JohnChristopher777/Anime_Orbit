import React, { useEffect } from "react";
import { useGlobalContext } from "../context/global";
import AnimeCard from "./AnimeCard";
import SEO from "./SEO";
import Footer from "./Footer";
import { RefreshCw, Calendar, Compass, Clock } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import CatalogGenreFilter, { filterCatalogByGenre } from "./CatalogGenreFilter";
import SakugaButton from "./ui/SakugaButton";
import SpotlightCard from "./ui/SpotlightCard";

export const Upcoming: React.FC = () => {
  const [genre, setGenre] = React.useState("ALL");
  const {
    upcomingAnime,
    upcomingPage,
    hasMoreUpcoming,
    getUpcomingAnime,
    loading,
  } = useGlobalContext();
  const visibleAnime = React.useMemo(() => filterCatalogByGenre(upcomingAnime, genre), [genre, upcomingAnime]);
  const [countdownLabel, setCountdownLabel] = React.useState("");

  React.useEffect(() => {
    const computeNextSeason = () => {
      const now = new Date();
      const month = now.getMonth();
      const year = now.getFullYear();
      const nextQuarterStartMonth = month < 3 ? 3 : month < 6 ? 6 : month < 9 ? 9 : 0;
      const nextYear = nextQuarterStartMonth === 0 ? year + 1 : year;
      const target = new Date(nextYear, nextQuarterStartMonth, 1);
      const diffDays = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86_400_000));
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

  const handleLoadMore = () => {
    if (!loading && hasMoreUpcoming) {
      getUpcomingAnime(upcomingPage + 1);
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
        {/* Header with Upcoming Season Countdown */}
        <div className="upcoming-radar-banner rounded-2xl px-5 sm:px-7 py-5 flex items-center justify-between flex-wrap gap-4 shadow-2xl">
          <div className="relative z-10 min-w-0 flex items-center gap-4">
            <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl border border-sky-400/45 bg-sky-500/15 text-sky-300">
              <Calendar size={21} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-montserrat font-extrabold uppercase tracking-[0.14em] text-sky-300">
                  Release Radar
                </span>
                {countdownLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-montserrat font-bold text-sky-200">
                    <Clock size={11} />
                    {countdownLabel}
                  </span>
                )}
              </div>
              <h1 className="font-staatliches font-bold text-3xl sm:text-4xl text-white tracking-wider leading-tight">
                Upcoming Anime
              </h1>
              <p className="text-xs text-neutral-300 mt-0.5">
                Track announced seasons, premieres, and films before episode one airs.
              </p>
            </div>
          </div>
          <div className="catalog-page-tools relative z-10">
            <span className="catalog-count">{upcomingAnime.length} Titles Loaded</span>
            <CatalogGenreFilter items={upcomingAnime} value={genre} onChange={setGenre} />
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
                <AnimeCard key={`upcoming-${anime.mal_id}-${idx}`} anime={anime} />
              ))}
            </div>
            {!visibleAnime.length && <div className="catalog-filter-empty">No {genre} titles are loaded yet. Choose another genre.</div>}

            {hasMoreUpcoming && (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <SakugaButton
                  onClick={handleLoadMore}
                  disabled={loading}
                  effect="slash"
                  className="px-8 py-3.5 text-sm shadow-xl"
                >
                  <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                  <span>
                    {loading
                      ? "Loading more..."
                      : `Load More (${upcomingAnime.length} loaded)`}
                  </span>
                </SakugaButton>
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
