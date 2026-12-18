import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Check,
  ExternalLink,
  Flag,
  MessageSquare,
  Pencil,
  PlayCircle,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { MangaWatchlistItem, WatchlistItem } from "../context/WatchlistContext";
import { acquireBodyScrollLock } from "../utils/bodyScrollLock";
import { formatDateDDMMYYYY } from "../utils/dateFormat";
import SumiBrushDivider from "./ui/SumiBrushDivider";

interface ProgressRoadmapDialogProps {
  item: WatchlistItem | MangaWatchlistItem | null;
  mediaType: "anime" | "manga";
  onClose: () => void;
}

const readableDate = (value?: string) =>
  formatDateDDMMYYYY(value) || "Saved earlier";

const plainText = (value = "") => value.replace(/==(.+?)==/g, "$1");

const ProgressRoadmapDialog: React.FC<ProgressRoadmapDialogProps> = ({
  item,
  mediaType,
  onClose,
}) => {
  useEffect(() => {
    if (!item) return;
    const releaseScrollLock = acquireBodyScrollLock();
    const closeOnEscape = (event: KeyboardEvent) =>
      event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      releaseScrollLock();
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [item, onClose]);

  if (!item || typeof document === "undefined") return null;

  const isManga = mediaType === "manga";
  const isMovie = !isManga && /movie|film/i.test(String(item.type || ""));
  const notes = [...(item.progressNotes || [])].sort(
    (left, right) =>
      Date.parse(left.createdAt || "") - Date.parse(right.createdAt || ""),
  );
  const progress = Number(item.progress || 0);
  const total = Number(
    isManga ? (item as MangaWatchlistItem).chapters || 0 : item.episodes || 0,
  );
  const pct = total > 0 ? Math.min(100, Math.round((progress / total) * 100)) : 0;

  return createPortal(
    <div
      className="quick-roadmap__backdrop !bg-black/75"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="quick-roadmap frosted-liquid helix-scroll-frame !border-0 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-roadmap-title"
      >
        <div className="helix-scroll-rod" aria-hidden="true" />
        <header className="!border-b-0 !pb-2">
          <div className="min-w-0">
            <span
              className="text-[11px] font-montserrat font-bold uppercase tracking-[0.12em]"
              style={{ color: "var(--helix-active-accent, #ffd700)" }}
            >
              {isManga ? "Reading Log Book" : "Watch Log Book"}
            </span>
            <h2 id="quick-roadmap-title" className="text-xl font-montserrat font-extrabold text-white mt-0.5 break-words">
              {item.title}
            </h2>
            <p className="text-xs text-neutral-300 mt-1">
              {progress}
              {total > 0 ? ` / ${total}` : ""}{" "}
              {isManga ? "chapters" : isMovie ? "movie" : "episodes"} ·{" "}
              <span className="font-semibold text-white">{item.status}</span>
            </p>
            {total > 0 && (
              <div className="mt-2.5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    background: "var(--helix-active-accent, #ffd700)",
                  }}
                />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log book"
            className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.16] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        <SumiBrushDivider className="px-4" />
        <div className="quick-roadmap__timeline">
          <article className="!bg-white/[0.06] !border-0">
            <i>
              <Flag size={14} />
            </i>
            <div>
              <span>Added to library</span>
              <strong>{readableDate(item.addedAt)}</strong>
            </div>
          </article>
          {item.startDate && (
            <article className="!bg-white/[0.06] !border-0">
              <i>
                <PlayCircle size={14} />
              </i>
              <div>
                <span>{isManga ? "Started reading" : "Started watching"}</span>
                <strong>{readableDate(item.startDate)}</strong>
              </div>
            </article>
          )}
          {notes.map((entry, index) => (
            <article
              className="is-memory !bg-white/[0.08] !border-0"
              key={entry.id || `${entry.createdAt}-${index}`}
            >
              <i>
                <MessageSquare size={14} />
              </i>
              <div className="min-w-0">
                <span>
                  {isMovie
                    ? "Movie note"
                    : `${isManga ? "Chapter" : "Episode"} ${entry.progress}`}
                </span>
                <strong>{readableDate(entry.createdAt)}</strong>
                <p className="break-words">{plainText(entry.note)}</p>
              </div>
            </article>
          ))}
          {item.endDate && (
            <article className="!bg-white/[0.06] !border-0">
              <i>
                <Check size={14} />
              </i>
              <div>
                <span>Finished</span>
                <strong>{readableDate(item.endDate)}</strong>
              </div>
            </article>
          )}
        </div>

        {item.personalNotes && (
          <div className="quick-roadmap__afterthought !bg-white/[0.06] !border-0">
            <BookOpen size={15} />
            <div className="min-w-0">
              <span>After-thought</span>
              <p className="break-words">{plainText(item.personalNotes)}</p>
            </div>
          </div>
        )}

        <footer>
          <Link to={`/${mediaType}/${item.mal_id}`} onClick={onClose}>
            Open title <ExternalLink size={13} />
          </Link>
          <Link
            className="is-primary"
            to={`/watchlist?media=${mediaType}&edit=${item.mal_id}`}
            onClick={onClose}
          >
            <Pencil size={13} /> Edit in {isManga ? "reading list" : "watchlist"}
          </Link>
        </footer>
      </section>
    </div>,
    document.body,
  );
};

export default ProgressRoadmapDialog;
