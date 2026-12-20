import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Layers3,
  Search,
  Star,
  Users,
  Filter,
} from "lucide-react";
import {
  getFranchiseGroups,
  getPopularAnime,
  searchAnime,
} from "../services/anilist";
import ProgressiveImage from "./ProgressiveImage";
import SEO from "./SEO";
import Footer from "./Footer";
import AppDropdown from "./AppDropdown";
import SakugaButton from "./ui/SakugaButton";
import SpotlightCard from "./ui/SpotlightCard";
import StatefulButton from "./ui/StatefulButton";
import RaijinSpinner from "./ui/RaijinSpinner";
import AnimateIcon from "./ui/AnimateIcon";

const asFallbackGroups = (items: any[]) =>
  items.map((item) => ({
    ...item,
    franchiseEntries: 1,
    popularity: item.scored_by || item.popularity || 0,
  }));

const groupEntries = async (items: any[]) => {
  if (!items.length) return [];
  try {
    const grouped = await getFranchiseGroups(items.map((item) => item.mal_id));
    return grouped.length ? grouped : asFallbackGroups(items);
  } catch {
    return asFallbackGroups(items);
  }
};

export default function FranchiseExplorer() {
  const [groups, setGroups] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<any[] | null>(null);
  const [searching, setSearching] = React.useState(false);
  const [sort, setSort] = React.useState("AUDIENCE");

  const loadPage = React.useCallback(
    async (nextPage: number, append: boolean) => {
      append ? setLoadingMore(true) : setLoading(true);
      try {
        const result = await getPopularAnime(24, nextPage);
        const nextGroups = await groupEntries(result.media || []);
        setGroups((current) => {
          const merged = append ? [...current, ...nextGroups] : nextGroups;
          return [
            ...new Map(merged.map((entry) => [entry.mal_id, entry])).values(),
          ];
        });
        setPage(nextPage);
        setHasMore(Boolean(result.pageInfo?.hasNextPage));
      } catch {
        if (!append) setGroups([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    void loadPage(1, false);
  }, [loadPage]);

  React.useEffect(() => {
    const query = search.trim();
    if (!query) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const matches = await searchAnime(query, 24);
        const grouped = await groupEntries(matches || []);
        if (active) setSearchResults(grouped);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  const visible = React.useMemo(() => {
    const entries = [...(searchResults ?? groups)];
    if (sort === "SCORE") return entries.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    if (sort === "ENTRIES") return entries.sort((a, b) => Number(b.franchiseEntries || 1) - Number(a.franchiseEntries || 1));
    if (sort === "TITLE") return entries.sort((a, b) => String(a.title_english || a.title).localeCompare(String(b.title_english || b.title)));
    return entries.sort((a, b) => Number(b.popularity || b.scored_by || 0) - Number(a.popularity || a.scored_by || 0));
  }, [groups, searchResults, sort]);

  return (
    <div className="min-h-screen bg-transparent text-white">
      <SEO
        title="Anime Franchise Rankings | Anime Helix"
        description="Explore connected anime seasons, movies, OVAs and source manga as complete franchises."
        keywords="anime franchises, anime watch order, connected anime seasons"
        url="https://animehelix.web.app/franchises"
        pageType="CollectionPage"
        structuredData={{
          "@type": "ItemList",
          "@id": "https://animehelix.web.app/franchises#franchise-list",
          name: "Anime franchise guides",
          numberOfItems: visible.length,
          itemListElement: visible.slice(0, 50).map((group, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: group.title_english || group.title,
            url: `https://animehelix.web.app/franchise/${group.mal_id}`,
          })),
        }}
        breadcrumbs={[
          { name: "Anime Helix", url: "https://animehelix.web.app/" },
          { name: "Franchise library", url: "https://animehelix.web.app/franchises" },
        ]}
      />
      <main className="franchise-page flex flex-col gap-5 sm:gap-7 min-w-0">
        <Link to="/" className="md:hidden helix-back-btn">
          <ArrowLeft size={16} />
          <span>Back</span>
        </Link>
        <header className="franchise-page__hero franchise-page__catalog-head liquid-glass rounded-2xl p-4 sm:p-6">
          <div className="franchise-page__title-block flex items-start gap-3.5 min-w-0">
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-[#ffd700]/12 text-[#ffd700] !normal-case">
              <AnimateIcon animation="layers" animateOnMount><Layers3 size={20} /></AnimateIcon>
            </span>
            <div className="min-w-0">
              <h1>Franchise Library</h1>
              <p>
                See seasons, sequels, movies and side stories as one complete
                series, with a release-order guide for every entry.
              </p>
            </div>
          </div>
          <div className="franchise-page__catalog-tools">
            <label className="franchise-page__search">
              <Search size={17} className="relative z-10 text-[#ffd700]/75" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search any anime franchise" />
              {searching && <RaijinSpinner size={15} />}
            </label>
            <div className="catalog-genre-filter"><Filter size={14} /><AppDropdown ariaLabel="Sort franchises" value={sort} onChange={setSort} options={[{ value: "AUDIENCE", label: "Largest audience" }, { value: "SCORE", label: "Highest rated" }, { value: "ENTRIES", label: "Most releases" }, { value: "TITLE", label: "Title A–Z" }]} /></div>
          </div>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 9 }).map((_, index) => (
              <div key={index} className="frosted-liquid flex items-center gap-3.5 rounded-2xl p-3">
                <span className="h-[118px] w-[94px] rounded-xl image-skeleton-card flex-shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <span className="block h-3 w-1/3 rounded-full image-skeleton-card" />
                  <span className="block h-4 w-4/5 rounded-full image-skeleton-card" />
                  <span className="block h-3 w-1/2 rounded-full image-skeleton-card" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length > 0 ? (
          <>
            <div className="franchise-page__grid">
              {visible.map((group, index) => (
                <Link
                  to={`/franchise/${group.mal_id}`}
                  key={group.mal_id}
                  data-sakuga="pulse"
                  className="sakuga-shine min-w-0"
                >
                  <ProgressiveImage
                    src={
                      group.images?.jpg?.large_image_url ||
                      group.images?.jpg?.image_url
                    }
                    alt=""
                    wrapperClassName="franchise-page__cover"
                    className="h-full w-full object-cover"
                  />
                  <span className="franchise-page__rank">#{index + 1}</span>
                  <div className="franchise-page__card-shade" />
                  <div className="franchise-page__card-copy min-w-0">
                    <span>
                      {group.franchiseEntries > 1
                        ? `${group.franchiseEntries} connected releases`
                        : "Franchise guide"}
                    </span>
                    <h2 className="break-words">{group.title_english || group.title}</h2>
                    <p>
                      <span>
                        <Star size={12} fill="currentColor" />
                        {group.score || "N/A"}
                      </span>
                      <span>
                        <Users size={12} />
                        {Number(group.popularity || 0).toLocaleString()}
                      </span>
                    </p>
                    <strong>
                      View release order <ArrowRight size={14} />
                    </strong>
                  </div>
                </Link>
              ))}
            </div>
            {!searchResults && hasMore && (
              <div className="flex justify-center pt-6">
                <StatefulButton
                  state={loadingMore ? "loading" : "idle"}
                  loadingLabel="Loading more..."
                  onClick={() => void loadPage(page + 1, true)}
                  className="bg-[#ffd700] hover:bg-[#ffe14a] text-black px-8 py-3.5 text-sm shadow-xl"
                >
                  <span>{visible.length} franchises loaded · Load more</span>
                  <ArrowRight size={16} />
                </StatefulButton>
              </div>
            )}
          </>
        ) : (
          <SpotlightCard className="franchise-page__empty frosted-liquid rounded-3xl">
            <Layers3 size={34} className="text-[#ffd700]/75" />
            <strong>
              {search
                ? "No matching franchise found"
                : "Franchise rankings are temporarily unavailable"}
            </strong>
            <p>
              {search
                ? "Try another title or its English name."
                : "Please try again shortly."}
            </p>
          </SpotlightCard>
        )}
      </main>
      <Footer />
    </div>
  );
}
