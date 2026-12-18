import React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import AnimeCard from "./AnimeCard";
import CatalogGenreFilter, { filterCatalogByGenre } from "./CatalogGenreFilter";
import TapePullStrip from "./ui/TapePullStrip";

interface AnimeRowProps {
  title: string;
  items: any[];
  to: string;
  loading?: boolean;
  genre?: string;
  showGenreFilter?: boolean;
}

const RowSkeleton = () => (
  <TapePullStrip variant="cinema" ariaLabel="Loading titles" viewportClassName="catalog-row">
    {Array.from({ length: 7 }).map((_, index) => (
      <div className="catalog-row__item" key={index}>
        <div className="image-skeleton-card aspect-[2/3] rounded-2xl" />
        <div className="mt-3 h-3.5 w-4/5 rounded-full image-skeleton-card" />
        <div className="mt-2 h-3 w-2/5 rounded-full image-skeleton-card" />
      </div>
    ))}
  </TapePullStrip>
);

export const AnimeRow: React.FC<AnimeRowProps> = ({
  title,
  items,
  to,
  loading = false,
  genre: controlledGenre,
  showGenreFilter = true,
}) => {
  const [localGenre, setLocalGenre] = React.useState("ALL");
  const activeGenre = controlledGenre ?? localGenre;
  const visibleItems = React.useMemo(
    () => filterCatalogByGenre(items, activeGenre),
    [activeGenre, items],
  );
  const titleId = `${title.replace(/\s+/g, "-").toLowerCase()}-title`;

  return (
    <section className="home-rail" aria-labelledby={titleId}>
      <div className="home-rail__header">
        <h2 id={titleId}>{title}</h2>
        <div className="home-rail__actions">
          {showGenreFilter && (
            <CatalogGenreFilter
              items={items}
              value={localGenre}
              onChange={setLocalGenre}
              compact
            />
          )}
          <Link to={to} className="home-rail__link frosted-liquid">
            <span>View All</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <RowSkeleton />
      ) : (
        <TapePullStrip
          variant="cinema"
          ariaLabel={title}
          viewportClassName="catalog-row"
        >
          {visibleItems.slice(0, 14).map((anime, index) => (
            <div className="catalog-row__item" key={`${title}-${anime.mal_id}-${index}`}>
              <AnimeCard anime={anime} />
            </div>
          ))}
          {visibleItems.length > 0 && (
            <Link
              className="catalog-row__more frosted-liquid"
              to={to}
              aria-label={`Look for more ${title}`}
            >
              <span>Explore more</span>
              <strong>{title}</strong>
              <i>
                <ArrowRight size={20} />
              </i>
            </Link>
          )}
          {!visibleItems.length && !loading && (
            <p className="catalog-row__empty">
              No {activeGenre} titles are loaded in this row yet.
            </p>
          )}
        </TapePullStrip>
      )}
    </section>
  );
};

export default React.memo(AnimeRow);
