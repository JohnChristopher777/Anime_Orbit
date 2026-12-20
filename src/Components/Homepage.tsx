import React, { Suspense, lazy } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Binoculars,
  BookOpen,
  ListTodo,
  Layers3,
  ArrowRight,
  Heart,
  User,
  MessageCircle,
  MessageSquare,
  Info,
  Mic2,
  Quote,
  RefreshCw,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Play,
  NotebookPen,
  X,
} from "lucide-react";
import { useGlobalContext } from "../context/global";
import HeroCarousel from "./HeroCarousel";
import ScrollReveal from "./ui/ScrollReveal";
import AnimateIcon from "./ui/AnimateIcon";
import SEO from "./SEO";
import AnimeRow from "./AnimeRow";
import ProgressiveImage from "./ProgressiveImage";
import CatalogGenreFilter from "./CatalogGenreFilter";
import { getPopularVoiceActors } from "../services/anilist";
import { useWatchlist, type MangaWatchlistItem, type WatchlistItem } from "../context/WatchlistContext";
import ScoreSlider from "./ScoreSlider";
import ProgressRoadmapDialog from "./ProgressRoadmapDialog";
import HankoCounter from "./ui/HankoCounter";
import SakugaSlider from "./ui/SakugaSlider";
import { nextLinearItem, POPULAR_QUOTE_ROTATION } from "../data/popularQuotes";
import { acquireBodyScrollLock } from "../utils/bodyScrollLock";
import SpotlightCard from "./ui/SpotlightCard";
import MovingBorderCard from "./ui/MovingBorderCard";
import SakugaButton from "./ui/SakugaButton";
import { triggerSakugaBurst } from "./ui/SakugaCanvas";

import Footer from "./Footer";

const Popular = lazy(() => import("./Popular"));
const SeasonPolls = lazy(() => import("./SeasonPolls"));
const FranchiseRankings = lazy(() => import("./FranchiseRankings"));

const homeProgressTime = (item: WatchlistItem) => {
  const time = Date.parse(item.updatedAt || item.startDate || item.addedAt || "");
  return Number.isFinite(time) ? time : 0;
};

const HomeProgressEditor: React.FC<{
  item: WatchlistItem | MangaWatchlistItem;
  mediaType: "anime" | "manga";
  onClose: () => void;
  onSave: (updates: { progress: number; userScore?: number; progressNotes?: Array<{ progress: number; note: string; createdAt: string }> }) => Promise<void>;
}> = ({ item, mediaType, onClose, onSave }) => {
  const total = Number(mediaType === "manga" ? (item as MangaWatchlistItem).chapters || 0 : item.episodes || 0);
  const unit = mediaType === "manga" ? "chapter" : "episode";
  const [progress, setProgress] = React.useState(Number(item.progress || 0));
  const [score, setScore] = React.useState(Number(item.userScore || 0));
  const [thought, setThought] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const safeProgress = Math.max(0, total > 0 ? Math.min(total, progress) : progress);
  const reachedFinal = total > 0 && safeProgress >= total;

  React.useEffect(() => {
    const releaseScrollLock = acquireBodyScrollLock();
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      releaseScrollLock();
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updates: { progress: number; userScore?: number; progressNotes?: Array<{ progress: number; note: string; createdAt: string }> } = { progress: safeProgress };
      const cleanThought = thought.trim().slice(0, 600);
      if (cleanThought) {
        updates.progressNotes = [
          ...(Array.isArray(item.progressNotes) ? item.progressNotes : []),
          {
            id: typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            progress: safeProgress,
            note: cleanThought,
            createdAt: new Date().toISOString(),
          },
        ].slice(-100);
      }
      if (reachedFinal && score > 0) updates.userScore = score;
      await onSave(updates);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="home-progress-editor" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form role="dialog" aria-modal="true" aria-labelledby="home-progress-editor-title" onSubmit={submit} className="frosted-liquid !border-0">
        <header>
          <div><span>Quick {mediaType === "manga" ? "reading" : "progress"} log</span><h2 id="home-progress-editor-title">{item.title}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close progress editor"><X size={19} /></button>
        </header>
        <div className="space-y-3 py-1">
          <div className="flex items-center justify-between gap-2 text-xs font-montserrat font-semibold text-neutral-300">
            <span>{mediaType === "manga" ? "Chapters read" : "Episodes watched"}</span>
            <strong className="text-white tabular-nums">
              {total > 0 ? `${safeProgress} / ${total}` : `${safeProgress} logged`}
            </strong>
          </div>
          {total > 0 && (
            <SakugaSlider
              value={safeProgress}
              min={0}
              max={total}
              step={1}
              unitLabel={mediaType === "manga" ? "chapters" : "episodes"}
              disabled={saving}
              onChange={(next) => setProgress(next)}
              ariaLabel={`${unit} progress slider`}
            />
          )}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <HankoCounter
              value={safeProgress}
              min={0}
              max={total > 0 ? total : undefined}
              step={1}
              disabled={saving}
              showJump
              onChange={(next) => setProgress(next)}
              ariaLabel={`${unit} progress`}
            />
            <small className="text-[11px] text-neutral-400">
              {total > 0 ? `of ${total} ${mediaType === "manga" ? "chapters" : "episodes"}` : `Total ${unit} count is not confirmed`}
            </small>
          </div>
        </div>
        <label className="home-progress-editor__thought">
          <span>Thought at {unit} {safeProgress}</span>
          <textarea value={thought} maxLength={600} onChange={(event) => setThought(event.target.value)} placeholder={`What stood out at this ${unit}? This will be saved to the title's progress memories.`} />
          <small>Optional · attached to this exact {unit} count</small>
        </label>
        {reachedFinal ? (
          <ScoreSlider id="home-quick-score" label="Final rating" value={score} onChange={setScore} disabled={saving} />
        ) : (
          <p className="home-progress-editor__rating-note">Rating unlocks when you reach the confirmed final {unit}.</p>
        )}
        <footer>
          <Link to={`/watchlist?media=${mediaType}&edit=${item.mal_id}`} onClick={onClose}>Open full {mediaType === "manga" ? "reading list" : "watchlist"}</Link>
          <button type="submit" disabled={saving}><NotebookPen size={16} />{saving ? "Saving…" : "Save progress"}</button>
        </footer>
      </form>
    </div>,
    document.body,
  );
};

const HomeProgressDeck: React.FC = () => {
  const { watchlist, mangaWatchlist, loading, updateWatchlistEntry, updateMangaWatchlistEntry } = useWatchlist();
  const animeCandidates = React.useMemo(
    () =>
      watchlist
        .filter((item) => item.status === "Watching" || item.status === "Caught Up")
        .sort((a, b) => {
          if (Boolean(a.isCurrent) !== Boolean(b.isCurrent)) return a.isCurrent ? -1 : 1;
          const statusA = a.status === "Watching" ? 0 : 1;
          const statusB = b.status === "Watching" ? 0 : 1;
          return statusA - statusB || homeProgressTime(b) - homeProgressTime(a);
        }),
    [watchlist],
  );
  const mangaCandidates = React.useMemo(
    () =>
      mangaWatchlist
        .filter((item) => item.status === "Reading" || item.status === "Caught Up")
        .sort((a, b) => {
          const statusA = a.status === "Reading" ? 0 : 1;
          const statusB = b.status === "Reading" ? 0 : 1;
          return statusA - statusB || homeProgressTime(b) - homeProgressTime(a);
        }),
    [mangaWatchlist],
  );
  // Start with Anime while the watchlists are still hydrating. The fallback
  // effect below moves to Manga only when there truly are no Anime entries.
  const [mediaType, setMediaType] = React.useState<"anime" | "manga">("anime");
  const candidates = mediaType === "anime" ? animeCandidates : mangaCandidates;
  const signature = `${mediaType}:` + candidates.map((item) => `${item.mal_id}:${item.status}:${Boolean(item.isCurrent)}:${item.updatedAt || ""}`).join("|");
  const [deckIds, setDeckIds] = React.useState<number[]>([]);
  const startX = React.useRef<number | null>(null);
  const [dragX, setDragX] = React.useState(0);
  const [sliding, setSliding] = React.useState<"next" | "previous" | null>(null);
  const slideTimer = React.useRef<number | null>(null);
  const mediaSwitchTimer = React.useRef<number | null>(null);
  const mediaSettleTimer = React.useRef<number | null>(null);
  const mediaChosenByUser = React.useRef(false);
  const [mediaSwitching, setMediaSwitching] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<WatchlistItem | MangaWatchlistItem | null>(null);
  const [roadmapItem, setRoadmapItem] = React.useState<WatchlistItem | MangaWatchlistItem | null>(null);

  React.useEffect(() => {
    if (loading || mediaChosenByUser.current) return;
    // Firestore listeners can resolve a few milliseconds apart. Keep Anime as
    // the true default even if Manga happens to arrive first.
    if (animeCandidates.length && mediaType !== "anime") setMediaType("anime");
    else if (!animeCandidates.length && mangaCandidates.length && mediaType !== "manga") setMediaType("manga");
  }, [loading, mediaType, animeCandidates.length, mangaCandidates.length]);

  React.useEffect(() => {
    const nextIds = candidates.map((item) => item.mal_id);
    setDeckIds((current) => {
      const retained = current.filter((id) => nextIds.includes(id));
      const added = nextIds.filter((id) => !retained.includes(id));
      const currentId = candidates.find((item) => item.isCurrent)?.mal_id;
      const merged = [...retained, ...added];
      if (!currentId) return merged;
      return [currentId, ...merged.filter((id) => id !== currentId)];
    });
  }, [signature]);

  React.useEffect(() => () => {
    if (slideTimer.current !== null) window.clearTimeout(slideTimer.current);
    if (mediaSwitchTimer.current !== null) window.clearTimeout(mediaSwitchTimer.current);
    if (mediaSettleTimer.current !== null) window.clearTimeout(mediaSettleTimer.current);
  }, []);

  const ordered = deckIds
    .map((id) => candidates.find((item) => item.mal_id === id))
    .filter(Boolean) as Array<WatchlistItem | MangaWatchlistItem>;

  const shuffle = (direction: "next" | "previous") => {
    if (sliding || ordered.length < 2) return;
    setSliding(direction);
    slideTimer.current = window.setTimeout(() => {
      setDeckIds((current) => direction === "next"
        ? [...current.slice(1), current[0]]
        : [current[current.length - 1], ...current.slice(0, -1)]);
      setDragX(0);
      setSliding(null);
      slideTimer.current = null;
    }, 230);
  };

  const switchMedia = (nextType: "anime" | "manga") => {
    if (nextType === mediaType || mediaSwitching) return;
    const nextCandidates = nextType === "anime" ? animeCandidates : mangaCandidates;
    if (!nextCandidates.length) return;
    mediaChosenByUser.current = true;
    setMediaSwitching(true);
    mediaSwitchTimer.current = window.setTimeout(() => {
      const nextIds = nextCandidates.map((item) => item.mal_id);
      const currentId = nextCandidates.find((item) => item.isCurrent)?.mal_id;
      setDeckIds(currentId ? [currentId, ...nextIds.filter((entry) => entry !== currentId)] : nextIds);
      setDragX(0);
      setSliding(null);
      setMediaType(nextType);
      mediaSwitchTimer.current = null;
      mediaSettleTimer.current = window.setTimeout(() => {
        setMediaSwitching(false);
        mediaSettleTimer.current = null;
      }, 40);
    }, 140);
  };

  if (loading || (!animeCandidates.length && !mangaCandidates.length) || ordered.length === 0) return null;

  return (
    <section className="home-progress" aria-labelledby="home-progress-title">
      <header className="home-progress__header">
        <div>
          <span><Play size={14} fill="currentColor" /> Your active queue</span>
          <div className="home-progress__headline">
            <h2 id="home-progress-title">Any progress?</h2>
            <div className="home-progress__headline-actions">
              {animeCandidates.length > 0 && mangaCandidates.length > 0 && (
                <div className="home-progress__media-toggle" role="tablist" aria-label="Choose progress media">
                  {(["anime", "manga"] as const).map((typeOption) => {
                    const active = mediaType === typeOption;
                    return (
                      <button
                        key={typeOption}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={active ? "is-active" : ""}
                        onClick={() => switchMedia(typeOption)}
                        disabled={mediaSwitching}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-progress-media-pill"
                            className="home-progress__media-pill"
                            transition={{ type: "spring", stiffness: 520, damping: 32 }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 capitalize">{typeOption}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <span className="home-progress__count">{ordered.length} active</span>
            </div>
          </div>
          <p>Swipe or tap either side of the card to browse, then log your latest progress.</p>
        </div>
      </header>

      <div className="home-progress__deck-wrap">
        <div className="home-progress__deck" aria-live="polite" data-sliding={sliding || undefined} data-media-switching={mediaSwitching || undefined}>
          {ordered.length > 1 && (
            <>
              <button
                type="button"
                className="home-progress__edge-btn home-progress__edge-btn--prev"
                aria-label="Previous active title"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  shuffle("previous");
                }}
                disabled={Boolean(sliding)}
              >
                <ChevronLeft size={18} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                className="home-progress__edge-btn home-progress__edge-btn--next"
                aria-label="Next active title (swipe or click)"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  shuffle("next");
                }}
                disabled={Boolean(sliding)}
              >
                <ChevronsRight size={19} strokeWidth={2.5} className="home-progress__mobile-chevrons" />
              </button>
            </>
          )}
          {ordered.slice(0, 3).map((item, position) => {
            const progress = Number(item.progress || 0);
            const total = Number(mediaType === "manga" ? (item as MangaWatchlistItem).chapters || 0 : item.episodes || 0);
            const percent = total > 0 ? Math.min(100, (progress / total) * 100) : 0;
            return (
              <article
                key={`${mediaType}-${item.mal_id}`}
                className={`home-progress__card ${position === 0 ? "is-front" : ""}`}
                style={{
                  "--deck-position": position,
                  "--swipe-x": position === 0 ? `${dragX}px` : "0px",
                } as React.CSSProperties}
                onPointerDown={position === 0 ? (event) => {
                  startX.current = event.clientX;
                  event.currentTarget.setPointerCapture(event.pointerId);
                } : undefined}
                onPointerMove={position === 0 ? (event) => {
                  if (startX.current !== null) setDragX(event.clientX - startX.current);
                } : undefined}
                onPointerUp={position === 0 ? (event) => {
                  const releasedX = startX.current === null ? dragX : event.clientX - startX.current;
                  if (Math.abs(releasedX) >= 55) shuffle(releasedX < 0 ? "next" : "previous");
                  else setDragX(0);
                  startX.current = null;
                } : undefined}
                onPointerCancel={position === 0 ? () => {
                  startX.current = null;
                  setDragX(0);
                } : undefined}
              >
                <ProgressiveImage
                  src={item.image_url || item.image}
                  alt=""
                  wrapperClassName="home-progress__backdrop"
                  className="h-full w-full object-cover"
                />
                <div className="home-progress__scrim" />
                <ProgressiveImage
                  src={item.image_url || item.image}
                  alt={`${item.title} poster`}
                  wrapperClassName="home-progress__poster"
                  className="h-full w-full object-cover"
                />
                <div className="home-progress__content">
                  <div className="home-progress__badges">
                    <span data-status={item.status === "Caught Up" ? "caught-up" : "watching"}>{item.status}</span>
                    {mediaType === "anime" && item.isCurrent && <b>Current</b>}
                  </div>
                  <h3>
                    <Link
                      to={`/${mediaType}/${item.mal_id}`}
                      title={item.title}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {item.title}
                    </Link>
                  </h3>
                  <p>{progress}{total > 0 ? ` of ${total}` : ""} {mediaType === "manga" ? "chapters read" : "episodes watched"}</p>
                  <div className="home-progress__bar" aria-label={`${Math.round(percent)} percent complete`}><i style={{ width: `${percent}%` }} /></div>
                  <div className="home-progress__card-actions">
                    <button type="button" className="home-progress__log" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setEditingItem(item); }}>
                      <NotebookPen size={16} />Edit Log
                    </button>
                    <button
                      type="button"
                      className="home-progress__roadmap"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => { event.stopPropagation(); setRoadmapItem(item); }}
                    >
                      <ListTodo size={16} /> Roadmap
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      {editingItem && <HomeProgressEditor key={`${mediaType}-${editingItem.mal_id}`} item={editingItem} mediaType={mediaType} onClose={() => setEditingItem(null)} onSave={(updates) => mediaType === "manga" ? updateMangaWatchlistEntry(editingItem.mal_id, updates) : updateWatchlistEntry(editingItem.mal_id, updates)} />}
      <ProgressRoadmapDialog item={roadmapItem} mediaType={mediaType} onClose={() => setRoadmapItem(null)} />
    </section>
  );
};

type HomeQuote = { line: string; character: string; anime: string };
type VoiceConnection = {
  actor: { id: number; name: string };
  first: {
    characterId: number;
    character: string;
    characterImage?: string;
    animeId: number;
    anime: string;
  };
  second: {
    characterId: number;
    character: string;
    characterImage?: string;
    animeId: number;
    anime: string;
  };
};

const DiscoverySpotlight: React.FC = () => {
  const [quote, setQuote] = React.useState<HomeQuote>(POPULAR_QUOTE_ROTATION[0]);
  const [voiceFact, setVoiceFact] = React.useState<VoiceConnection | null>(
    null,
  );
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setQuote(nextLinearItem(POPULAR_QUOTE_ROTATION, "popular-quotes") || POPULAR_QUOTE_ROTATION[0]);
    const castResult = await Promise.resolve(getPopularVoiceActors(12, "Japanese"))
      .then((value) => ({ status: "fulfilled" as const, value }))
      .catch((reason) => ({ status: "rejected" as const, reason }));

    if (castResult.status === "fulfilled") {
      const connections = castResult.value.flatMap((actor: any) => {
        const roles = [
          ...new Map(
            (actor.characterMedia?.edges || [])
              .flatMap((edge: any) =>
                (edge.characters || []).map((character: any) => [
                  character.id,
                  {
                    characterId: character.id,
                    character: character.name?.full,
                    characterImage:
                      character.image?.large || character.image?.medium,
                    animeId: edge.node?.id,
                    anime:
                      edge.node?.title?.english || edge.node?.title?.romaji,
                  },
                ]),
              )
              .filter(([id]: any) => id),
          ).values(),
        ] as any[];
        if (roles.length < 2) return [];
        return [
          {
            actor: { id: actor.id, name: actor.name?.full },
            first: roles[0],
            second:
              roles.find((role) => role.animeId !== roles[0].animeId) ||
              roles[1],
          },
        ];
      });
      if (connections.length)
        setVoiceFact(nextLinearItem(connections, "popular-voice-facts") || connections[0]);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <section
      id="home-discovery"
      className="home-discovery-pulse"
      aria-labelledby="home-discovery-title"
    >
      <header>
        <div>
          <span>
            <AnimateIcon animation="sparkle" animateOnMount><Sparkles size={15} /></AnimateIcon> Discovery pulse
          </span>
          <h2 id="home-discovery-title">A new trail into anime</h2>
          <p>
            Follow a quote, connect familiar voices, or open the complete
            discovery workspace.
          </p>
        </div>
        <div className="home-discovery-pulse__actions">
          <SakugaButton
            variant="ghost"
            effect="slash"
            onClick={() => void refresh()}
            disabled={loading}
            className="!py-2 !px-3.5 !text-xs"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            New facts
          </SakugaButton>
          <Link to="/discovery" data-sakuga="impact">
            Explore Discovery <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      <div className="home-discovery-pulse__grid">
        <SpotlightCard as="article" className="home-discovery-quote !rounded-2xl min-w-0">
          <Quote size={25} />
          <div>
            <span>Popular quote trail</span>
            <blockquote>“{quote.line}”</blockquote>
            <p>
              {quote.character} <small>from {quote.anime}</small>
            </p>
          </div>
          <Link to="/discovery?tool=dialogue" aria-label="Open quote search">
            <ArrowRight size={18} />
          </Link>
        </SpotlightCard>

        <SpotlightCard as="article" className="home-discovery-voice !rounded-2xl min-w-0">
          <div
            className="home-discovery-voice__characters"
            aria-label="Connected characters"
          >
            {voiceFact ? (
              <>
                <Link
                  to={`/character/${voiceFact.first.characterId}`}
                  aria-label={`Open ${voiceFact.first.character}`}
                  title={voiceFact.first.character}
                >
                  <ProgressiveImage
                    src={voiceFact.first.characterImage}
                    fallbackSrc="/noimage.jpg"
                    alt={voiceFact.first.character}
                    wrapperClassName="home-discovery-voice__character"
                    className="h-full w-full object-contain"
                  />
                </Link>
                <Link
                  to={`/character/${voiceFact.second.characterId}`}
                  aria-label={`Open ${voiceFact.second.character}`}
                  title={voiceFact.second.character}
                >
                  <ProgressiveImage
                    src={voiceFact.second.characterImage}
                    fallbackSrc="/noimage.jpg"
                    alt={voiceFact.second.character}
                    wrapperClassName="home-discovery-voice__character"
                    className="h-full w-full object-contain"
                  />
                </Link>
              </>
            ) : (
              <>
                <div className="home-discovery-voice__character">
                  <User size={25} />
                </div>
                <div className="home-discovery-voice__character">
                  <User size={25} />
                </div>
              </>
            )}
          </div>
          <div>
            <span>
              <Mic2 size={14} /> Did you know?
            </span>
            {voiceFact ? (
              <p>
                The same Japanese voice actor,{" "}
                <Link
                  className="home-discovery-voice__actor-link"
                  to={`/voice-actor/${voiceFact.actor.id}`}
                >
                  {voiceFact.actor.name}
                </Link>
                , voiced{" "}
                <Link to={`/character/${voiceFact.first.characterId}`}>
                  {voiceFact.first.character}
                </Link>{" "}
                in{" "}
                <Link to={`/anime/${voiceFact.first.animeId}`}>
                  {voiceFact.first.anime}
                </Link>{" "}
                and{" "}
                <Link to={`/character/${voiceFact.second.characterId}`}>
                  {voiceFact.second.character}
                </Link>{" "}
                in{" "}
                <Link to={`/anime/${voiceFact.second.animeId}`}>
                  {voiceFact.second.anime}
                </Link>
                .
              </p>
            ) : (
              <p>
                Explore Japanese voice actors and discover the characters they
                connect across different anime.
              </p>
            )}
          </div>
          <Link
            to="/discovery?tool=voices"
            aria-label="Open voice cast explorer"
            data-sakuga="pulse"
          >
            <ArrowRight size={18} />
          </Link>
        </SpotlightCard>
      </div>
    </section>
  );
};

const FEATURE_LINKS = [
  {
    to: "/discovery",
    icon: Binoculars,
    eyebrow: "Anime Finder",
    title: "Find an anime",
    copy: "Search with a screenshot, scene description, quote, mood, or titles you already enjoy.",
    details: ["Screenshot search", "Scene search", "Quote search"],
    action: "Open Anime Finder",
    artworkIndex: 1,
    layout: "spotlight",
  },
  {
    to: "/watchlist",
    icon: ListTodo,
    eyebrow: "Watchlist",
    title: "Track anime and manga",
    copy: "Update episode or chapter progress, choose a status, and keep dates and notes with each title.",
    details: ["Episode progress", "Reading progress", "Notes & dates"],
    action: "View Watchlist",
    artworkIndex: 3,
    layout: "reverse",
  },
  {
    to: "/manga",
    icon: BookOpen,
    eyebrow: "Manga",
    title: "Browse manga",
    copy: "Search the manga catalogue, check publication details, and add titles to your reading list.",
    details: ["Manga search", "Publication status", "Chapter totals"],
    action: "Browse Manga",
    artworkIndex: 5,
    layout: "banner",
  },
  {
    to: "/genres",
    icon: Layers3,
    eyebrow: "Genres",
    title: "Browse by genre",
    copy: "Open Action, Romance, Fantasy, Slice of Life, Mystery, and other familiar categories.",
    details: ["17 genres", "Popular titles", "Sort and filter"],
    action: "Browse Genres",
    artworkIndex: 7,
    layout: "split",
  },
  {
    to: "/favourites",
    icon: Heart,
    eyebrow: "Favorites",
    title: "Favorites and tier lists",
    copy: "Save favorite anime and manga, then rank your anime in a personal tier list.",
    details: ["Anime favorites", "Manga favorites", "Tier list"],
    action: "View Favorites",
    artworkIndex: 2,
    layout: "reverse",
  },
  {
    to: "/profile",
    icon: User,
    eyebrow: "Profile",
    title: "Your anime stats",
    copy: "See episodes watched, estimated watch time, top genres, list activity, and your anime fingerprint.",
    details: ["Watch time", "Top genres", "Anime fingerprint"],
    action: "View Profile",
    artworkIndex: 4,
    layout: "banner",
  },
  {
    to: "/community",
    icon: MessageSquare,
    eyebrow: "Community",
    title: "Series discussion threads",
    copy: "Join episode, season, chapter, and movie threads with inline GIF/image links and spoiler blur.",
    details: ["Episode threads", "GIF paste", "Open to read"],
    action: "Open Community",
    artworkIndex: 6,
    layout: "split",
  },
  {
    to: "/community?view=history",
    icon: MessageCircle,
    eyebrow: "My Activity",
    title: "Your reviews & comments",
    copy: "Revisit every score, review, and comment reply you posted across anime and manga in one hub.",
    details: ["Ratings", "Written reviews", "Comment history"],
    action: "View My Activity",
    artworkIndex: 8,
    layout: "reverse",
  },
  {
    to: "/about",
    icon: Info,
    eyebrow: "Anime Helix",
    title: "About this project",
    copy: "Learn what Anime Helix includes, how recommendations work, and how account data is handled.",
    details: ["Features", "Data & privacy", "Project details"],
    action: "About Anime Helix",
    artworkIndex: 0,
    layout: "banner",
  },
];

const FeaturePreview = ({ feature }: { feature: string }) => {
  if (feature === "discovery")
    return (
      <div className="feature-demo feature-demo--finder">
        <span>Describe a scene…</span>
        <div>
          <i />
          <b>3 close matches</b>
        </div>
        <div>
          <i />
          <b>92% match</b>
        </div>
      </div>
    );
  if (feature === "watchlist")
    return (
      <div className="feature-demo feature-demo--tracker">
        <header>
          <b>Watching</b>
          <span>12 titles</span>
        </header>
        <div>
          <i style={{ width: "76%" }} />
          <b>18 / 24 episodes</b>
        </div>
        <div>
          <i style={{ width: "42%" }} />
          <b>5 / 12 episodes</b>
        </div>
        <div>
          <i style={{ width: "90%" }} />
          <b>Caught up</b>
        </div>
      </div>
    );
  if (feature === "manga")
    return (
      <div className="feature-demo feature-demo--manga">
        <div>
          <span>CH. 108</span>
        </div>
        <div>
          <span>CH. 109</span>
        </div>
        <aside>
          <b>Continue reading</b>
          <small>Page 16 of 32</small>
        </aside>
      </div>
    );
  if (feature === "genres")
    return (
      <div className="feature-demo feature-demo--genres">
        <span>Action</span>
        <span>Romance</span>
        <span>Fantasy</span>
        <span>Slice of Life</span>
        <span>Mystery</span>
        <b>Pick your mood</b>
      </div>
    );
  if (feature === "favourites")
    return (
      <div className="feature-demo feature-demo--tiers">
        <div>
          <b>S</b>
          <i />
          <i />
          <i />
        </div>
        <div>
          <b>A</b>
          <i />
          <i />
        </div>
        <div>
          <b>B</b>
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  if (feature === "profile")
    return (
      <div className="feature-demo feature-demo--profile">
        <svg viewBox="0 0 100 100">
          <polygon points="50,8 90,38 75,86 25,86 10,38" />
          <polygon points="50,20 80,41 69,74 31,71 22,41" />
        </svg>
        <div>
          <b>246h</b>
          <span>watch time</span>
          <b>612</b>
          <span>episodes</span>
        </div>
      </div>
    );
  if (feature === "my-reviews")
    return (
      <div className="feature-demo feature-demo--reviews">
        <strong>9.0</strong>
        <div>
          <b>Worth the journey</b>
          <p>Great character growth and a finale that lands.</p>
          <span>Helpful · 42</span>
        </div>
      </div>
    );
  if (feature === "my-comments")
    return (
      <div className="feature-demo feature-demo--chat">
        <div>
          <i />
          That final scene changed everything.
        </div>
        <div>
          <i />
          Exactly — the callback was perfect.
        </div>
        <span>Reply to the discussion…</span>
      </div>
    );
  return (
    <div className="feature-demo feature-demo--about">
      <b>DISCOVER</b>
      <i />
      <b>TRACK</b>
      <i />
      <b>READ</b>
      <i />
      <b>DISCUSS</b>
    </div>
  );
};

export function Homepage() {
  const {
    search,
    popularAnime,
    searchResults,
    loading,
    topAiringAnime,
    upcomingAnime,
    airingAnime,
    getPopularAnime,
    getAiringAnime,
    getTopAiringAnime,
    getUpcomingAnime,
  } = useGlobalContext();
  const [homeLoading, setHomeLoading] = React.useState(true);
  const [homeGenre, setHomeGenre] = React.useState("ALL");
  const requestedHomeData = React.useRef(false);

  React.useEffect(() => {
    if (requestedHomeData.current) return;
    requestedHomeData.current = true;

    const requests: Promise<void>[] = [];
    if (!popularAnime.length) requests.push(getPopularAnime(1));
    if (!airingAnime.length) requests.push(getAiringAnime(1));
    if (!topAiringAnime.length) requests.push(getTopAiringAnime());
    if (!upcomingAnime.length) requests.push(getUpcomingAnime(1));

    Promise.allSettled(requests).finally(() => setHomeLoading(false));
  }, [
    popularAnime.length,
    airingAnime.length,
    topAiringAnime.length,
    upcomingAnime.length,
    getPopularAnime,
    getAiringAnime,
    getTopAiringAnime,
    getUpcomingAnime,
  ]);

  const switchComponent = () => {
    const safeSearchResults = Array.isArray(searchResults) ? searchResults : [];
    const safePopularAnime = Array.isArray(popularAnime) ? popularAnime : [];

    if (search) {
      if (loading) {
        return <AnimeRow title="Search results" items={[]} to="/" loading />;
      }
      if (safeSearchResults.length > 0) {
        return <Popular rendered="search" popularAnime={safeSearchResults} />;
      } else {
        return (
          <div className="text-center py-24 bg-neutral-900/40 max-w-2xl mx-auto rounded-2xl border border-white/5 my-8 space-y-2">
            <h3 className="font-montserrat font-bold text-lg text-white">
              No Anime Found
            </h3>
            <p className="text-neutral-400 text-sm">
              We couldn't find any results matching "{search}". Try searching
              with a different keyword or title!
            </p>
          </div>
        );
      }
    }

    return (
      <div className="home-catalog">
        <ScrollReveal><HomeProgressDeck /></ScrollReveal>
        <div className="home-catalog__filter">
          <div>
            <strong>Choose your genre</strong>
          </div>
          <CatalogGenreFilter
            items={[
              ...safePopularAnime,
              ...(Array.isArray(airingAnime) ? airingAnime : []),
              ...(Array.isArray(upcomingAnime) ? upcomingAnime : []),
            ]}
            value={homeGenre}
            onChange={setHomeGenre}
          />
        </div>
        <ScrollReveal>
          <AnimeRow
            title="Most Popular"
            items={safePopularAnime}
            to="/popular"
            loading={homeLoading}
            genre={homeGenre}
            showGenreFilter={false}
          />
        </ScrollReveal>
        <ScrollReveal>
          <AnimeRow
            title="New Episodes"
            items={Array.isArray(airingAnime) ? airingAnime : []}
            to="/airing"
            loading={homeLoading}
            genre={homeGenre}
            showGenreFilter={false}
          />
        </ScrollReveal>
        <ScrollReveal>
          <AnimeRow
            title="Coming Soon"
            items={Array.isArray(upcomingAnime) ? upcomingAnime : []}
            to="/upcoming"
            loading={homeLoading}
            genre={homeGenre}
            showGenreFilter={false}
          />
        </ScrollReveal>
        <ScrollReveal><SeasonPolls /></ScrollReveal>
        <ScrollReveal><FranchiseRankings anime={safePopularAnime} /></ScrollReveal>
        <ScrollReveal><DiscoverySpotlight /></ScrollReveal>
        <ScrollReveal>
        <section
          className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6"
          aria-labelledby="feature-guide-title"
        >
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="feature-guide-title"
                className="font-montserrat text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
              >
                Explore Anime Helix
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-md">
              Every tool built for real anime and manga fans—fast search, progress roadmaps, tier lists, and threaded discussions.
            </p>
          </header>

          {/* Error Makes Clever / Aceternity-inspired asymmetric Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURE_LINKS.map(
              (
                {
                  to,
                  icon: Icon,
                  eyebrow,
                  title,
                  copy,
                  details,
                  action,
                  artworkIndex,
                },
                idx,
              ) => {
                const artworkAnime = [...topAiringAnime, ...safePopularAnime][
                  artworkIndex
                ];
                const artwork =
                  artworkAnime?.banner_image ||
                  artworkAnime?.images?.jpg?.large_image_url;
                const isSpotlightTile = idx === 0;
                const spanClass =
                  idx === 0 || idx === 4 ? "md:col-span-2 lg:col-span-2" : "";

                const cardBody = (
                  <Link
                    to={to}
                    data-sakuga={isSpotlightTile ? "slash" : "impact"}
                    className="helix-bento-media group relative flex flex-col justify-between h-full min-h-[210px] sm:min-h-[230px] p-5 sm:p-6 overflow-hidden rounded-[calc(1.25rem-1.5px)] min-w-0"
                  >
                    {artwork && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        aria-hidden="true"
                      >
                        <ProgressiveImage
                          src={artwork}
                          alt=""
                          wrapperClassName="w-full h-full"
                          className="w-full h-full object-cover opacity-20 group-hover:opacity-30 group-hover:scale-105 transition-all duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b11] via-[#0b0b11]/82 to-[#0b0b11]/45" />
                      </div>
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd700]/30 bg-[#ffd700]/10 px-2.5 py-1 text-[11px] font-bold text-[#ffd700]">
                        <AnimateIcon animation="pop" animateOnMount><Icon size={13} /></AnimateIcon>
                        {eyebrow}
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-neutral-300 group-hover:border-[#ffd700] group-hover:bg-[#ffd700] group-hover:text-black transition-all">
                        <AnimateIcon animation="nudge-right"><ArrowRight size={14} /></AnimateIcon>
                      </span>
                    </div>

                    <div className="relative z-10 mt-6 space-y-2 min-w-0">
                      <h3 className="font-montserrat text-lg sm:text-xl font-extrabold text-white group-hover:text-[#ffd700] transition-colors break-words">
                        {title}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed line-clamp-2">
                        {copy}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {details.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full bg-white/[0.09] px-2.5 py-0.5 text-[10px] font-semibold text-neutral-200 backdrop-blur-sm"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Link>
                );

                return isSpotlightTile ? (
                  <MovingBorderCard key={to} className={`min-w-0 ${spanClass}`}>
                    {cardBody}
                  </MovingBorderCard>
                ) : (
                  <SpotlightCard
                    key={to}
                    className={`rounded-[1.25rem] min-w-0 ${spanClass}`}
                  >
                    {cardBody}
                  </SpotlightCard>
                );
              },
            )}
          </div>
        </section>
        </ScrollReveal>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent text-white font-sans flex flex-col relative">
      <SEO
        title="Anime Helix | Track Anime & Manga, Notes, Reviews & Tier Lists"
        description="Anime Helix, formerly Anime Orbit, is your anime and manga tracking DNA: keep watchlists, episode and chapter notes, reviews, ratings, tier lists, franchise guides, and discovery tools in one place."
        keywords="Anime Helix, Anime Orbit, AnimeOrbit, anime tracker, manga tracker, anime watchlist, episode notes, manga chapter log, anime reviews, anime ratings, anime tier lists, franchise watch order, One Piece, Naruto, Attack on Titan, Jujutsu Kaisen, Solo Leveling, Demon Slayer, Frieren"
        image="/icon/one-piece-luffy-5.png"
        imageAlt="Monkey D. Luffy from One Piece on Anime Helix"
        url="https://animehelix.web.app/"
      />
      {!search && (
        <HeroCarousel trendingAnime={topAiringAnime} loading={homeLoading} />
      )}

      <main className={`flex-1 ${search ? "mt-24 px-4" : ""}`}>
        <Suspense
          fallback={
            <div className="page-skeleton" aria-label="Loading page">
              <span />
              <span />
              <span />
            </div>
          }
        >
          {switchComponent()}
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

export default Homepage;
