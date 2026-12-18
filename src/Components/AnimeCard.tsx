import React from "react";
import { Link } from "react-router-dom";
import { Star, Trash } from "lucide-react";
import ProgressiveImage from "./ProgressiveImage";
import { isMovieFormat } from "../utils/mediaLinks";

const prefetchedDetails = new Set<string>();

const prefetchDetails = (mediaType: "anime" | "manga", id: number) => {
  const key = `${mediaType}-${id}`;
  if (prefetchedDetails.has(key)) return;
  prefetchedDetails.add(key);
  void import("../services/anilist")
    .then((service) => mediaType === "manga"
      ? service.getMangaDetailsCombined(id)
      : service.getAnimeDetailsCombined(id))
    .catch(() => prefetchedDetails.delete(key));
};

export interface AnimeCardProps {
  anime: {
    mal_id: number;
    title?: string;
    title_english?: string;
    images?: {
      jpg?: {
        large_image_url?: string;
        image_url?: string;
      };
    };
    image?: string;
    image_url?: string;
    score?: number | string | null;
    type?: string;
    episodes?: number | null;
    chapters?: number | null;
    format?: string;
    year?: number | null;
  };
  onRemove?: (animeId: number) => void;
  compact?: boolean;
  mediaType?: "anime" | "manga";
}

export const AnimeCard = React.forwardRef<HTMLDivElement, AnimeCardProps>(
  ({ anime, onRemove, compact = false, mediaType = "anime" }, ref) => {
    const imageUrl =
      anime.images?.jpg?.large_image_url ||
      anime.images?.jpg?.image_url ||
      anime.image ||
      anime.image_url ||
      "";
    const smallImageUrl = anime.images?.jpg?.image_url;
    const responsiveSources = smallImageUrl && smallImageUrl !== imageUrl
      ? `${smallImageUrl} 320w, ${imageUrl} 600w`
      : undefined;

    const isManga = mediaType === "manga";
    const displayTitle = anime.title || anime.title_english || (isManga ? "Unknown Manga" : "Unknown Anime");
    const score = anime.score;

    return (
      <div
        ref={ref}
        className={`group relative flex flex-col min-w-0 bg-transparent rounded-xl transition-transform duration-200 hover:-translate-y-1.5 ${compact ? "" : "h-full"}`}
      >
        <Link
          to={`/${mediaType}/${anime.mal_id}`}
          data-sakuga="pulse"
          onPointerEnter={() => prefetchDetails(mediaType, anime.mal_id)}
          onFocus={() => prefetchDetails(mediaType, anime.mal_id)}
          className={`flex flex-col min-w-0 text-inherit no-underline ${compact ? "" : "flex-grow"}`}
        >
          {/* Cover Image Wrapper */}
          <div className="sakuga-shine relative w-full aspect-[2/3] overflow-hidden rounded-xl bg-[#121218] shadow-[0_8px_22px_rgba(0,0,0,.38)] ring-1 ring-white/[0.08] group-hover:ring-[#ffd700]/55 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.5),0_0_20px_rgba(255,215,0,0.12)] transition-all duration-300">
            <ProgressiveImage
              src={imageUrl}
              alt={displayTitle}
              loading="lazy"
              decoding="async"
              srcSet={responsiveSources}
              sizes="(max-width: 640px) 43vw, (max-width: 1280px) 20vw, 196px"
              wrapperClassName="w-full h-full"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {score && (
              <div className="absolute top-2.5 left-2.5 bg-[#0e0e12]/90 backdrop-blur-md border border-[#ffd700]/70 text-[#ffd700] px-2 py-0.5 rounded-lg text-xs font-bold flex items-center gap-1 z-10 shadow-lg">
                <Star size={11} fill="#ffd700" color="#ffd700" />
                <span>{score}</span>
              </div>
            )}
          </div>

          {/* Card Body */}
          <div className="pt-2.5 flex flex-col flex-grow justify-between">
            <h3 className="font-montserrat text-sm font-bold text-white mb-1.5 line-clamp-2 h-10 leading-snug group-hover:text-[#ffd700] transition-colors">
              {displayTitle}
            </h3>
            <div className="text-xs text-neutral-400 flex items-center justify-between mt-auto pt-2 font-medium border-t border-white/5">
              <span>{isManga ? (anime.format || anime.type || "Manga") : (anime.type || "TV")}</span>
              <span>
                {isManga
                  ? (anime.chapters ? `${anime.chapters} CH` : anime.year || "Ongoing")
                  : isMovieFormat(anime.type)
                    ? "Movie"
                    : anime.episodes
                      ? `${anime.episodes} EP`
                      : "TBA"}
              </span>
            </div>
          </div>
        </Link>

        {onRemove && (
          <button
            onClick={(e) => {
              e.preventDefault();
              onRemove(anime.mal_id);
            }}
            className={compact ? "absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-lg border border-red-400/25 bg-[#27171b] text-red-300 hover:bg-red-500 hover:text-white transition-colors cursor-pointer" : "w-full bg-red-500/10 hover:bg-red-500 border-t border-red-500/20 text-red-400 hover:text-white py-2 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"}
            aria-label={`Remove ${displayTitle}`}
            title="Remove from list"
          >
            <Trash size={13} />
            {!compact && <span>Remove</span>}
          </button>
        )}
      </div>
    );
  }
);

AnimeCard.displayName = "AnimeCard";
export default AnimeCard;
