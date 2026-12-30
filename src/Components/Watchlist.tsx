import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  useWatchlist,
  type WatchlistItem,
  type MangaWatchlistItem,
} from "../context/WatchlistContext";
import { useAuth } from "../context/AuthContext";
import AnimeCard from "./AnimeCard";
import ProgressiveImage from "./ProgressiveImage";
import AuthModal from "./AuthModal";
import RaijinSpinner from "./ui/RaijinSpinner";
import SignedOutGate from "./ui/SignedOutGate";
import SEO from "./SEO";
import {
  ListTodo,
  Share2,
  Copy,
  ExternalLink,
  X,
  Check,
  LogIn,
  Plus,
  Search,
  Save,
  Trash2,
  NotebookPen,
  Star,
  RotateCcw,
  Clock3,
  Layers3,
  Pin,
  MessageSquare,
  Highlighter,
  CalendarDays,
  Maximize2,
  Pencil,
  PlayCircle,
  BookOpen,
  Flag,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  getFranchiseGroups,
  getPopularAnime,
  getPopularManga,
  searchAnime,
  searchManga,
  getMediaGuideEntry,
} from "../services/anilist";
import AppDropdown from "./AppDropdown";
import { statusAtKnownTotal } from "../utils/trackingStatus";
import Footer from "./Footer";
import ScoreSlider from "./ScoreSlider";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { acquireBodyScrollLock } from "../utils/bodyScrollLock";
import { createSharedListPayload, encodeSharedList, sortSharedListItems } from "../utils/sharedList";
import { usePublicShareOwner } from "../hooks/usePublicShareOwner";
import MediaEntryDialog, { type MediaGuideEntry } from "./MediaEntryDialog";
import { formatDateDDMMYYYY } from "../utils/dateFormat";
import AnimatedTabs from "./ui/AnimatedTabs";
import SakugaButton from "./ui/SakugaButton";
import HankoCounter from "./ui/HankoCounter";
import SakugaSlider from "./ui/SakugaSlider";
import StatusStampPicker from "./ui/StatusStampPicker";

interface TrackerFieldsProps {
  item: WatchlistItem | MangaWatchlistItem;
  mediaType: "anime" | "manga";
  onSave: (updates: {
    status?: string;
    startDate?: string;
    endDate?: string;
    personalNotes?: string;
    progress?: number;
    userScore?: number | null;
  }) => Promise<void>;
  onCancel: () => void;
}

interface ProgressLogTarget {
  id: number;
  mediaType: "anime" | "manga";
  item: WatchlistItem | MangaWatchlistItem;
}

interface ProgressLogDialogProps {
  title: string;
  targets: ProgressLogTarget[];
  onClose: () => void;
  onUpdate: (
    target: ProgressLogTarget,
    progressNotes: NonNullable<WatchlistItem["progressNotes"]>,
    progress: number,
  ) => Promise<void>;
  onPersonalNoteUpdate: (
    target: ProgressLogTarget,
    personalNotes: string,
  ) => Promise<void>;
}

const statusToken = (status = "") => status.toLowerCase().replace(/\s+/g, "-");

const trackerTimestamp = (item: WatchlistItem | MangaWatchlistItem) => {
  const timestamp = Date.parse(item.startDate || item.addedAt || "9999-12-31");
  return Number.isFinite(timestamp) ? timestamp : Number.MAX_SAFE_INTEGER;
};

const animeStatusOrder: Record<string, number> = {
  Watching: 0,
  "Plan to Watch": 1,
  "Caught Up": 2,
  Completed: 3,
  "On-Hold": 4,
  Dropped: 5,
};

const mangaStatusOrder: Record<string, number> = {
  Reading: 0,
  "Plan to Read": 1,
  "Caught Up": 2,
  Completed: 3,
  "On-Hold": 4,
  Dropped: 5,
};

const sortTrackedItems = <T extends WatchlistItem | MangaWatchlistItem>(
  items: T[],
  mediaType: "anime" | "manga",
) => {
  const order = mediaType === "manga" ? mangaStatusOrder : animeStatusOrder;
  return [...items].sort((a, b) => {
    const statusA = order[a.status || ""] ?? 99;
    const statusB = order[b.status || ""] ?? 99;
    return statusA - statusB || trackerTimestamp(a) - trackerTimestamp(b);
  });
};

type WatchlistSortMode =
  | "status"
  | "date-desc"
  | "date-asc"
  | "end-desc"
  | "end-asc"
  | "title-asc"
  | "title-desc";

const WATCHLIST_SORT_OPTIONS: Array<{ value: WatchlistSortMode; label: string }> = [
  { value: "status", label: "Status & Date" },
  { value: "date-desc", label: "Started (Newest)" },
  { value: "date-asc", label: "Started (Oldest)" },
  { value: "end-desc", label: "Finished (Newest)" },
  { value: "end-asc", label: "Finished (Oldest)" },
  { value: "title-asc", label: "A → Z" },
  { value: "title-desc", label: "Z → A" },
];

const displayStartDateOf = (item: Pick<WatchlistItem | MangaWatchlistItem, "startDate" | "addedAt">) =>
  item.startDate || (item.addedAt ? item.addedAt.slice(0, 10) : "");

const startedTimestamp = (item: Pick<WatchlistItem | MangaWatchlistItem, "startDate" | "addedAt">) => {
  if (item.startDate) {
    const parsed = Date.parse(`${item.startDate}T00:00:00`);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (item.addedAt) {
    const parsed = Date.parse(item.addedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const finishedTimestamp = (item: Pick<WatchlistItem | MangaWatchlistItem, "endDate" | "watchedAt">) => {
  if (item.endDate) {
    const parsed = Date.parse(`${item.endDate}T00:00:00`);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (item.watchedAt) {
    const parsed = Date.parse(item.watchedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const compareTitles = (a: WatchlistItem | MangaWatchlistItem, b: WatchlistItem | MangaWatchlistItem) =>
  String(a.title || a.title_english || "")
    .trim()
    .localeCompare(String(b.title || b.title_english || "").trim(), undefined, {
      sensitivity: "base",
      numeric: true,
    });

const sortByWatchlistMode = <T extends WatchlistItem | MangaWatchlistItem>(
  items: T[],
  mode: WatchlistSortMode,
  mediaType: "anime" | "manga",
): T[] => {
  if (mode === "status") {
    return sortTrackedItems(items, mediaType);
  }
  return [...items].sort((a, b) => {
    if (mode === "title-asc") {
      return compareTitles(a, b);
    }
    if (mode === "title-desc") {
      return compareTitles(b, a);
    }
    const isFinishedSort = mode === "end-desc" || mode === "end-asc";
    const tsA = isFinishedSort ? finishedTimestamp(a) : startedTimestamp(a);
    const tsB = isFinishedSort ? finishedTimestamp(b) : startedTimestamp(b);
    if (tsA === null && tsB === null) return compareTitles(a, b);
    if (tsA === null) return 1;
    if (tsB === null) return -1;
    return mode === "date-desc" || mode === "end-desc"
      ? tsB - tsA || compareTitles(a, b)
      : tsA - tsB || compareTitles(a, b);
  });
};

const deletedDateMillis = (value: any) =>
  value?.toMillis ? value.toMillis() : Date.parse(value || "");

const matchesWatchlistSearch = (
  item: WatchlistItem | MangaWatchlistItem,
  rawQuery: string,
) => {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  const genres = Array.isArray(item.genres) ? item.genres.join(" ") : "";
  return [
    item.title,
    item.title_english,
    item.status,
    item.personalNotes,
    item.type,
    (item as MangaWatchlistItem).format,
    genres,
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(query));
};

const personalScoreLabel = (score?: number | null) =>
  Number(score) > 0
    ? Number(score).toFixed(2).replace(/\.00$/, ".0")
    : "Not rated";

const TrackerFields: React.FC<TrackerFieldsProps> = ({
  item,
  mediaType,
  onSave,
  onCancel,
}) => {
  const [status, setStatus] = useState(
    item.status || (mediaType === "manga" ? "Plan to Read" : "Plan to Watch"),
  );
  const [startDate, setStartDate] = useState(displayStartDateOf(item));
  const [endDate, setEndDate] = useState(item.endDate || "");
  const [personalNotes, setPersonalNotes] = useState(item.personalNotes || "");
  const [progress, setProgress] = useState(Number(item.progress || 0));
  const [userScore, setUserScore] = useState(Number(item.userScore || 0));
  const [saving, setSaving] = useState(false);
  const progressTotal =
    mediaType === "manga"
      ? Number((item as MangaWatchlistItem).chapters || 0)
      : Number(item.episodes || 0);

  const changeProgress = (rawValue: number) => {
    const next = Math.max(0, progressTotal > 0 ? Math.min(progressTotal, rawValue) : rawValue);
    setProgress(next);
    if (progressTotal > 0 && next >= progressTotal)
      setStatus(statusAtKnownTotal(item.releaseStatus));
    else if (status === "Completed" || status === "Caught Up") setStatus(mediaType === "manga" ? "Reading" : "Watching");
  };

  const handleSave = async () => {
    if (startDate && endDate && endDate < startDate) {
      toast.error("Finish date cannot be before the start date");
      return;
    }
    setSaving(true);
    try {
      const normalizedStatus =
        progressTotal > 0 && progress >= progressTotal
          ? statusAtKnownTotal(item.releaseStatus)
          : (status === "Completed" || status === "Caught Up") &&
              progress < progressTotal
            ? mediaType === "manga"
              ? "Reading"
              : "Watching"
            : status;
      await onSave({
        status: normalizedStatus,
        startDate,
        endDate,
        personalNotes: personalNotes.trim(),
        progress,
        userScore: userScore > 0 ? userScore : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="tracker-fields">
      <div className="tracker-fields__body">
        <div className="tracker-fields__status space-y-2">
          <span>Status</span>
          <StatusStampPicker
            mediaType={mediaType}
            value={status}
            onChange={(nextStatus) => {
              setStatus(nextStatus);
              if ((nextStatus === "Completed" || nextStatus === "Caught Up") && progressTotal > 0)
                setProgress(progressTotal);
            }}
          />
        </div>
        <div className="tracker-fields__dates">
          <label>
            <span>Started</span>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>
          <label>
            <span>Finished</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>
        </div>
        <section className="progress-editor-panel space-y-3" aria-labelledby={`tracker-progress-title-${mediaType}-${item.mal_id}`}>
          <div className="progress-editor-panel__heading">
            <div><span>Progress</span><h3 id={`tracker-progress-title-${mediaType}-${item.mal_id}`}>{mediaType === "manga" ? "Chapter progress" : "Episode progress"}</h3></div>
            <strong>{progress}{progressTotal > 0 ? ` / ${progressTotal}` : ""}</strong>
          </div>
          {progressTotal > 0 && (
            <SakugaSlider
              value={progress}
              min={0}
              max={progressTotal}
              step={1}
              unitLabel={mediaType === "manga" ? "chapters" : "episodes"}
              onChange={changeProgress}
              ariaLabel={`${mediaType === "manga" ? "Chapter" : "Episode"} progress`}
            />
          )}
          <div className="progress-editor-panel__controls">
            <HankoCounter
              value={progress}
              min={0}
              max={progressTotal > 0 ? progressTotal : undefined}
              step={1}
              onChange={changeProgress}
              ariaLabel={`${mediaType === "manga" ? "chapter" : "episode"} progress`}
            />
          </div>
          {progressTotal > 0 && progress >= progressTotal && <p className="progress-editor-panel__complete"><Check size={13} /> All {mediaType === "manga" ? "chapters" : "episodes"} completed</p>}
        </section>
        <section
          className="rating-editor-panel"
          aria-labelledby={`tracker-rating-title-${mediaType}-${item.mal_id}`}
        >
          <div className="rating-editor-panel__heading">
            <div><span>Personal rating</span><h3 id={`tracker-rating-title-${mediaType}-${item.mal_id}`}>Rate this {mediaType}</h3></div>
            <p>Saved only to your list.</p>
          </div>
          <ScoreSlider
            id={`tracker-score-${mediaType}-${item.mal_id}`}
            label="Your score"
            value={userScore}
            onChange={setUserScore}
          />
        </section>
        <label className="tracker-fields__notes">
          <span>Personal notes</span>
          <textarea
            rows={2}
            maxLength={800}
            value={personalNotes}
            onChange={(event) => setPersonalNotes(event.target.value)}
            placeholder={
              mediaType === "manga"
                ? "Last chapter, favorite panel, thoughts..."
                : "Last episode, favorite arc, thoughts..."
            }
          />
        </label>
        <div className="tracker-fields__footer">
          <button
            type="button"
            className="is-primary"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={13} /> {saving ? "Saving..." : "Save changes"}
          </button>
          <button type="button" onClick={onCancel} disabled={saving}>
            <X size={13} /> Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

const progressLogTargetKey = (target: Pick<ProgressLogTarget, "id" | "mediaType">) =>
  `${target.mediaType}-${target.id}`;

const createProgressLogId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `log-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const diaryDateValue = (value?: string) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const highlightedDiaryText = (value = "") =>
  value.split(/(==.*?==)/g).filter(Boolean).map((part, index) =>
    part.startsWith("==") && part.endsWith("==")
      ? <mark key={`${part}-${index}`}>{part.slice(2, -2)}</mark>
      : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>,
  );

const plainDiaryText = (value = "") => value.replace(/==(.+?)==/g, "$1");

const ProgressLogDialog: React.FC<ProgressLogDialogProps> = ({
  title,
  targets,
  onClose,
  onUpdate,
  onPersonalNoteUpdate,
}) => {
  const [selectedTargetKey, setSelectedTargetKey] = useState(
    targets[0] ? progressLogTargetKey(targets[0]) : "",
  );
  const [entryProgress, setEntryProgress] = useState(
    Number(targets[0]?.item.progress || 0),
  );
  const [entryDate, setEntryDate] = useState(diaryDateValue());
  const [entryText, setEntryText] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<{
    targetKey: string;
    sourceIndex: number;
  } | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState("");
  const [saving, setSaving] = useState(false);
  const [afterThought, setAfterThought] = useState(
    targets[0]?.item.personalNotes || "",
  );
  const [savingAfterThought, setSavingAfterThought] = useState(false);
  const [afterThoughtEditing, setAfterThoughtEditing] = useState(false);
  const [guideLoadingKey, setGuideLoadingKey] = useState("");
  const [guideDialog, setGuideDialog] = useState<{
    entry: MediaGuideEntry;
    kind: "episode" | "chapter" | "movie";
    seriesTitle: string;
    fallbackImage?: string;
    loading: boolean;
  } | null>(null);
  const guideRequestRef = React.useRef(0);
  const entryTextRef = React.useRef<HTMLTextAreaElement>(null);
  const afterThoughtRef = React.useRef<HTMLTextAreaElement>(null);

  const selectedTarget =
    targets.find((target) => progressLogTargetKey(target) === selectedTargetKey) ||
    targets[0];
  const isMovieTarget = (target?: ProgressLogTarget) =>
    target?.mediaType === "anime" && /movie|film/i.test(String(target.item.type || ""));
  const selectedTotal = Number(
    isMovieTarget(selectedTarget)
      ? 1
      : selectedTarget?.mediaType === "manga"
      ? (selectedTarget.item as MangaWatchlistItem).chapters || 0
      : selectedTarget?.item.episodes || 0,
  );
  const selectedUnit = selectedTarget?.mediaType === "manga"
    ? "Chapter"
    : isMovieTarget(selectedTarget)
      ? "Movie"
      : "Episode";

  const timeline = useMemo(
    () =>
      targets
        .flatMap((target) =>
          (Array.isArray(target.item.progressNotes)
            ? target.item.progressNotes
            : []
          ).map((entry, sourceIndex) => ({
            ...entry,
            sourceIndex,
            target,
            targetKey: progressLogTargetKey(target),
            entryKey:
              entry.id ||
              `${progressLogTargetKey(target)}-${sourceIndex}-${entry.createdAt || entry.progress}`,
          })),
        )
        .sort((left, right) =>
          Date.parse(left.createdAt || "") - Date.parse(right.createdAt || "") ||
          Number(left.progress || 0) - Number(right.progress || 0),
        ),
    [targets],
  );
  const afterThoughtCount = targets.filter((target) =>
    progressLogTargetKey(target) === progressLogTargetKey(selectedTarget)
      ? Boolean(afterThought.trim())
      : Boolean(target.item.personalNotes?.trim()),
  ).length;
  const journalEntryCount = timeline.length + afterThoughtCount;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const releaseScrollLock = acquireBodyScrollLock();
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      releaseScrollLock();
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  useEffect(() => {
    if (!selectedTarget) return;
    if (!editingEntry)
      setEntryProgress(isMovieTarget(selectedTarget) ? 1 : Number(selectedTarget.item.progress || 0));
  }, [selectedTargetKey, selectedTarget?.item.progress, editingEntry]);

  useEffect(() => {
    setAfterThought(selectedTarget?.item.personalNotes || "");
    setAfterThoughtEditing(false);
  }, [selectedTargetKey]);

  const resetEditor = () => {
    setEditingEntry(null);
    setEntryText("");
    setEntryDate(diaryDateValue());
    setEntryProgress(isMovieTarget(selectedTarget) ? 1 : Number(selectedTarget?.item.progress || 0));
    setComposerOpen(false);
  };

  const startEntry = () => {
    setEditingEntry(null);
    setEntryText("");
    setEntryDate(diaryDateValue());
    setEntryProgress(isMovieTarget(selectedTarget) ? 1 : Number(selectedTarget?.item.progress || 0));
    setComposerOpen(true);
    window.setTimeout(() => entryTextRef.current?.focus(), 60);
  };

  const highlightSelection = (
    value: string,
    update: (next: string) => void,
    ref: React.RefObject<HTMLTextAreaElement | null>,
  ) => {
    const field = ref.current;
    if (!field || field.selectionStart === field.selectionEnd) {
      toast.info("Select the words you want to highlight first");
      return;
    }
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const next = `${value.slice(0, start)}==${value.slice(start, end)}==${value.slice(end)}`;
    update(next);
    window.setTimeout(() => {
      field.focus();
      field.setSelectionRange(start, end + 4);
    }, 0);
  };

  const saveEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedTarget || !entryText.trim()) return;
    const notes = Array.isArray(selectedTarget.item.progressNotes)
      ? [...selectedTarget.item.progressNotes]
      : [];
    const safeProgress = Math.max(
      0,
      selectedTotal > 0
        ? Math.min(selectedTotal, Number(entryProgress) || 0)
        : Number(entryProgress) || 0,
    );
    const now = new Date().toISOString();
    const journalDate = entryDate
      ? new Date(`${entryDate}T12:00:00`).toISOString()
      : now;
    if (
      editingEntry &&
      editingEntry.targetKey === progressLogTargetKey(selectedTarget) &&
      notes[editingEntry.sourceIndex]
    ) {
      notes[editingEntry.sourceIndex] = {
        ...notes[editingEntry.sourceIndex],
        id: notes[editingEntry.sourceIndex].id || createProgressLogId(),
        progress: safeProgress,
        note: entryText.trim().slice(0, 600),
        createdAt: journalDate,
        updatedAt: now,
      };
    } else {
      notes.push({
        id: createProgressLogId(),
        progress: safeProgress,
        note: entryText.trim().slice(0, 600),
        createdAt: journalDate,
      });
    }
    setSaving(true);
    try {
      await onUpdate(
        selectedTarget,
        notes.slice(-100),
        Math.max(Number(selectedTarget.item.progress || 0), safeProgress),
      );
      setEditingEntry(null);
      setEntryText("");
      setEntryDate(diaryDateValue());
      setEntryProgress(Math.max(Number(selectedTarget.item.progress || 0), safeProgress));
      setComposerOpen(false);
      toast.success(editingEntry ? "Log entry updated" : "Log entry saved");
    } finally {
      setSaving(false);
    }
  };

  const editEntry = (entry: (typeof timeline)[number]) => {
    setSelectedTargetKey(entry.targetKey);
    setEntryProgress(Number(entry.progress || 0));
    setEntryDate(diaryDateValue(entry.createdAt));
    setEntryText(entry.note || "");
    setComposerOpen(false);
    setEditingEntry({
      targetKey: entry.targetKey,
      sourceIndex: entry.sourceIndex,
    });
    setDeleteCandidate("");
    window.setTimeout(() => entryTextRef.current?.focus(), 60);
  };

  const deleteEntry = async (entry: (typeof timeline)[number]) => {
    if (deleteCandidate !== entry.entryKey) {
      setDeleteCandidate(entry.entryKey);
      return;
    }
    const notes = Array.isArray(entry.target.item.progressNotes)
      ? entry.target.item.progressNotes.filter(
          (_, index) => index !== entry.sourceIndex,
        )
      : [];
    setSaving(true);
    try {
      await onUpdate(
        entry.target,
        notes,
        Number(entry.target.item.progress || 0),
      );
      if (
        editingEntry?.targetKey === entry.targetKey &&
        editingEntry.sourceIndex === entry.sourceIndex
      )
        resetEditor();
      setDeleteCandidate("");
      toast.info("Log entry deleted");
    } finally {
      setSaving(false);
    }
  };

  const saveAfterThought = async () => {
    if (!selectedTarget) return;
    setSavingAfterThought(true);
    try {
      await onPersonalNoteUpdate(selectedTarget, afterThought.trim().slice(0, 800));
      setAfterThoughtEditing(false);
      toast.success("After-thought saved");
    } finally {
      setSavingAfterThought(false);
    }
  };

  const closeEntryGuide = () => {
    guideRequestRef.current += 1;
    setGuideLoadingKey("");
    setGuideDialog(null);
  };

  const openEntryGuide = async (entry: (typeof timeline)[number]) => {
    const number = Math.max(1, Number(entry.progress || 1));
    const key = `${entry.targetKey}-${number}`;
    const requestId = ++guideRequestRef.current;
    setGuideLoadingKey(key);
    try {
      const fallbackImage = (entry.target.item as any).image_url || (entry.target.item as any).image || "";
      const initialKind = entry.target.mediaType === "manga"
        ? "chapter"
        : isMovieTarget(entry.target)
          ? "movie"
          : "episode";
      // Open the same guide dialog used by Anime Item immediately. The diary
      // stays mounted behind it while focused metadata replaces the fallback.
      setGuideDialog({
        kind: initialKind,
        seriesTitle: entry.target.item.title,
        fallbackImage,
        loading: true,
        entry: {
          number,
          title: initialKind === "movie"
            ? entry.target.item.title
            : `${initialKind === "chapter" ? "Chapter" : "Episode"} ${number}`,
          summary: `Loading ${initialKind} details…`,
          thumbnail: fallbackImage,
          metadataAvailable: false,
        },
      });
      const result = await getMediaGuideEntry({
        mediaType: entry.target.mediaType === "manga" ? "MANGA" : "ANIME",
        id: entry.target.id,
        number,
        isMovie: isMovieTarget(entry.target),
        fallbackImage,
        fallbackTitle: entry.target.item.title,
        fallbackTotal: entry.target.mediaType === "manga"
          ? Number((entry.target.item as MangaWatchlistItem).chapters || 0)
          : Number(entry.target.item.episodes || 0),
        fallbackDuration: entry.target.item.duration,
      });
      if (guideRequestRef.current !== requestId) return;
      setGuideDialog({ ...result, loading: false });
    } catch {
      if (guideRequestRef.current !== requestId) return;
      setGuideDialog((current) => current ? {
        ...current,
        loading: false,
        entry: {
          ...current.entry,
          summary: "No published catalogue details are available for this entry yet.",
          metadataAvailable: false,
        },
      } : current);
      toast.info("The catalogue details for this entry are not available yet");
    } finally {
      if (guideRequestRef.current === requestId) setGuideLoadingKey("");
    }
  };

  const logCover =
    (selectedTarget?.item as any)?.image_url ||
    (selectedTarget?.item as any)?.images?.jpg?.large_image_url ||
    (selectedTarget?.item as any)?.images?.jpg?.image_url ||
    (selectedTarget?.item as any)?.image ||
    "";
  const logBanner =
    (selectedTarget?.item as any)?.bannerImage ||
    (selectedTarget?.item as any)?.coverImage ||
    logCover;

  return (
    <div
      className="franchise-memory-modal__backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="franchise-memory-modal series-log-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="series-log-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          {logBanner && (
            <img
              src={logBanner}
              alt=""
              aria-hidden="true"
              className="series-log-modal__header-art"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="series-log-modal__header-scrim" aria-hidden="true" />
          <div className="series-log-modal__header-copy">
            <span><MessageSquare size={14} /> Series progress log</span>
            <h2 id="series-log-title">{title}</h2>
            <p>Every thought is attached to the exact episode, movie, or chapter you choose.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close series log"><X size={19} /></button>
        </header>

        <div className="series-log-modal__body-wrap">
          {logCover && (
            <img
              src={logCover}
              alt=""
              aria-hidden="true"
              className="series-log-modal__body-art"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="series-log-modal__body-scrim" aria-hidden="true" />
          <div className="series-log-modal__diary-body">
        {composerOpen && !editingEntry && <form className="series-log-modal__composer" onSubmit={saveEntry}>
          {targets.length > 1 && (
            <div className="series-log-modal__series">
              <span>Series</span>
              <AppDropdown
                value={selectedTargetKey}
                disabled={saving || Boolean(editingEntry)}
                ariaLabel="Choose series for log entry"
                placeholder="Choose series"
                onChange={(nextValue) => setSelectedTargetKey(nextValue)}
                options={targets.map((target) => ({
                  value: progressLogTargetKey(target),
                  label: target.item.title || "Untitled",
                }))}
              />
            </div>
          )}
          <div className="series-log-modal__entry-row">
            <label>
              <span>Date</span>
              <input
                type="date"
                value={entryDate}
                disabled={saving}
                onChange={(event) => setEntryDate(event.target.value)}
              />
              <small>Your diary day</small>
            </label>
            <label>
              <span>{selectedUnit}</span>
              <input
                type="number"
                min={0}
                max={selectedTotal || undefined}
                value={entryProgress}
                disabled={saving}
                onChange={(event) => setEntryProgress(Math.max(0, Number(event.target.value) || 0))}
              />
              <small>{selectedTotal > 0 ? `of ${selectedTotal}` : "No confirmed total"}</small>
            </label>
            <label className="series-log-modal__feeling">
              <span>{editingEntry ? "Edit this memory" : "What happened here?"}</span>
              <textarea
                ref={entryTextRef}
                value={entryText}
                maxLength={600}
                rows={3}
                disabled={saving}
                onChange={(event) => setEntryText(event.target.value)}
                placeholder={`Your thoughts at ${selectedUnit.toLowerCase()} ${entryProgress}…`}
              />
            </label>
          </div>
          <div className="series-log-modal__composer-actions">
            <button type="button" onClick={() => highlightSelection(entryText, setEntryText, entryTextRef)} disabled={saving || !entryText}>
              <Highlighter size={13} /> Highlight selected
            </button>
            <button type="button" onClick={resetEditor} disabled={saving}><X size={13} /> Cancel</button>
            <button type="submit" className="is-primary" disabled={saving || !entryText.trim()}>
              <Save size={14} /> {saving ? "Saving…" : editingEntry ? "Save entry" : "Add to log"}
            </button>
          </div>
        </form>}

        <div className="franchise-memory-modal__list series-log-modal__timeline">
          <div className="series-log-modal__timeline-heading">
            <div>
              <strong>Journey so far</strong>
              <span>{journalEntryCount} {journalEntryCount === 1 ? "entry" : "entries"}</span>
            </div>
            {!composerOpen && !editingEntry && <button type="button" onClick={startEntry}><Plus size={13} /> New diary entry</button>}
          </div>
          {!timeline.length && (
            <div className="series-log-modal__empty">
              <MessageSquare size={25} />
              <strong>No episode or chapter thoughts yet</strong>
              <p>Add the first entry above. It will stay with this title in your watchlist.</p>
            </div>
          )}
          {timeline.map((entry) => {
            const isEditing = editingEntry?.targetKey === entry.targetKey &&
              editingEntry.sourceIndex === entry.sourceIndex;
            return <article key={entry.entryKey} className={isEditing ? "is-editing" : undefined}>
              <div>
                <time dateTime={entry.createdAt}>
                  <CalendarDays size={12} />
                  {entry.createdAt
                    ? formatDateDDMMYYYY(entry.createdAt)
                    : "Saved earlier"}
                </time>
                <button
                  type="button"
                  className="series-log-modal__entry-tag"
                  disabled={guideLoadingKey === `${entry.targetKey}-${Math.max(1, Number(entry.progress || 1))}`}
                  onClick={() => void openEntryGuide(entry)}
                  title="Open catalogue details"
                >
                  {guideLoadingKey === `${entry.targetKey}-${Math.max(1, Number(entry.progress || 1))}`
                    ? "Opening…"
                    : isMovieTarget(entry.target)
                      ? "Movie details"
                      : `${entry.target.mediaType === "manga" ? "Chapter" : "Episode"} ${entry.progress}`}
                </button>
              </div>
              {targets.length > 1 && <strong>{entry.target.item.title}</strong>}
              {isEditing ? <form className="series-log-modal__inline-editor" onSubmit={saveEntry}>
                <div className="series-log-modal__entry-row">
                  <label>
                    <span>Date</span>
                    <input
                      type="date"
                      value={entryDate}
                      disabled={saving}
                      onChange={(event) => setEntryDate(event.target.value)}
                    />
                    <small>Your diary day</small>
                  </label>
                  <label>
                    <span>{selectedUnit}</span>
                    <input
                      type="number"
                      min={0}
                      max={selectedTotal || undefined}
                      value={entryProgress}
                      disabled={saving}
                      onChange={(event) => setEntryProgress(Math.max(0, Number(event.target.value) || 0))}
                    />
                    <small>{selectedTotal > 0 ? `of ${selectedTotal}` : "No confirmed total"}</small>
                  </label>
                  <label className="series-log-modal__feeling">
                    <span>Edit this memory</span>
                    <textarea
                      ref={entryTextRef}
                      value={entryText}
                      maxLength={600}
                      rows={3}
                      disabled={saving}
                      onChange={(event) => setEntryText(event.target.value)}
                      placeholder={`Your thoughts at ${selectedUnit.toLowerCase()} ${entryProgress}…`}
                    />
                  </label>
                </div>
                <div className="series-log-modal__composer-actions">
                  <button type="button" onClick={() => highlightSelection(entryText, setEntryText, entryTextRef)} disabled={saving || !entryText}>
                    <Highlighter size={13} /> Highlight selected
                  </button>
                  <button type="button" onClick={resetEditor} disabled={saving}><X size={13} /> Cancel</button>
                  <button type="submit" className="is-primary" disabled={saving || !entryText.trim()}>
                    <Save size={14} /> {saving ? "Saving…" : "Save entry"}
                  </button>
                </div>
              </form> : <>
              <p>{highlightedDiaryText(entry.note)}</p>
              <footer>
                <time dateTime={entry.createdAt}>
                  {entry.updatedAt ? `Edited ${new Date(entry.updatedAt).toLocaleString()}` : "Original entry"}
                </time>
                <div>
                  <button type="button" onClick={() => editEntry(entry)} disabled={saving}><NotebookPen size={12} /> Edit</button>
                  <button type="button" className="is-delete" onClick={() => void deleteEntry(entry)} disabled={saving}>
                    <Trash2 size={12} /> {deleteCandidate === entry.entryKey ? "Delete?" : "Delete"}
                  </button>
                </div>
              </footer>
              </>}
            </article>;
          })}
        </div>

        <section className="series-log-modal__afterthought" aria-labelledby="series-afterthought-title">
          <div className="series-log-modal__afterthought-heading">
            <span><NotebookPen size={14} /> After-thought</span>
            <div>
              <h3 id="series-afterthought-title">Your overall note</h3>
              {targets.length > 1 && <small>{selectedTarget?.item.title}</small>}
            </div>
          </div>
          <div className={`series-log-modal__paper ${afterThoughtEditing ? "is-editing" : "is-readonly"}`}>
            {afterThoughtEditing ? <textarea
                ref={afterThoughtRef}
                value={afterThought}
                maxLength={800}
                rows={3}
                disabled={savingAfterThought}
                onChange={(event) => setAfterThought(event.target.value)}
                placeholder="What stayed with you after watching or reading this series?"
                aria-label="Overall personal note"
              /> : <p>{afterThought ? highlightedDiaryText(afterThought) : "No overall after-thought yet. Add one whenever the story leaves something with you."}</p>}
            {afterThoughtEditing && <span>{afterThought.length}/800</span>}
          </div>
          <div className="series-log-modal__afterthought-actions">
            {afterThoughtEditing ? <>
              <button type="button" onClick={() => highlightSelection(afterThought, setAfterThought, afterThoughtRef)} disabled={savingAfterThought || !afterThought}><Highlighter size={13} /> Highlight</button>
              <button type="button" onClick={() => { setAfterThought(selectedTarget?.item.personalNotes || ""); setAfterThoughtEditing(false); }} disabled={savingAfterThought}><X size={13} /> Cancel</button>
              <button type="button" className="is-primary" onClick={() => void saveAfterThought()} disabled={savingAfterThought || afterThought.trim() === (selectedTarget?.item.personalNotes || "").trim()}><Save size={13} /> {savingAfterThought ? "Saving…" : "Save"}</button>
            </> : <button type="button" onClick={() => { setAfterThoughtEditing(true); window.setTimeout(() => afterThoughtRef.current?.focus(), 60); }}><NotebookPen size={13} /> Edit after-thought</button>}
          </div>
        </section>
        </div>
        </div>
      </section>
      {guideDialog && <MediaEntryDialog
        entry={guideDialog.entry}
        kind={guideDialog.kind}
        seriesTitle={guideDialog.seriesTitle}
        fallbackImage={guideDialog.fallbackImage}
        loading={guideDialog.loading}
        onClose={closeEntryGuide}
        stackedOverDialog
      />}
    </div>
  );
};

export const Watchlist: React.FC = () => {
  const navigate = useNavigate();
  const {
    watchlist,
    mangaWatchlist,
    removeFromWatchlist,
    removeMangaFromWatchlist,
    updateWatchlistEntry,
    updateMangaWatchlistEntry,
    addToWatchlist,
    addMangaToWatchlist,
    deletedItems,
    restoreDeletedItem,
    permanentlyDeleteItem,
    emptyTrash,
    loading,
    setCurrentAnime,
  } = useWatchlist();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const publicShareOwner = usePublicShareOwner();
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [activeMangaFilter, setActiveMangaFilter] = useState<string>("All");
  const [sortMode, setSortMode] = useState<WatchlistSortMode>("status");
  const [listQuery, setListQuery] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mediaTab, setMediaTab] = useState<"anime" | "manga">("anime");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addQuery, setAddQuery] = useState("");
  const [addResults, setAddResults] = useState<any[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [expandedTracker, setExpandedTracker] = useState<string | null>(null);
  const [trackerEditing, setTrackerEditing] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [reviewedAnimeIds, setReviewedAnimeIds] = useState<Set<number>>(
    new Set(),
  );
  const [mergeFranchises, setMergeFranchises] = useState(false);
  const [franchiseGroups, setFranchiseGroups] = useState<any[]>([]);
  const [franchiseLoading, setFranchiseLoading] = useState(false);
  const [memoryLog, setMemoryLog] = useState<{
    title: string;
    targets: Array<{ id: number; mediaType: "anime" | "manga" }>;
  } | null>(null);

  const openSeriesMemories = (
    item: WatchlistItem | MangaWatchlistItem,
    itemMedia: "anime" | "manga",
  ) => {
    setMemoryLog({
      title: item.title,
      targets: [{ id: item.mal_id, mediaType: itemMedia }],
    });
  };

  const openFranchiseMemories = (item: any) => {
    setMemoryLog({
      title: item.title,
      targets: (item.members || []).map((member: WatchlistItem) => ({
        id: member.mal_id,
        mediaType: "anime" as const,
      })),
    });
  };

  const activeLogTargets = useMemo<ProgressLogTarget[]>(() => {
    if (!memoryLog) return [];
    return memoryLog.targets
      .map((target) => {
        const source = target.mediaType === "manga" ? mangaWatchlist : watchlist;
        const item = source.find((entry) => entry.mal_id === target.id);
        return item ? { ...target, item } : null;
      })
      .filter(Boolean) as ProgressLogTarget[];
  }, [memoryLog, mangaWatchlist, watchlist]);

  useEffect(() => {
    const requestedMedia = searchParams.get("media");
    if (requestedMedia === "anime" || requestedMedia === "manga") setMediaTab(requestedMedia);
    const editId = Number(searchParams.get("edit"));
    if (!Number.isFinite(editId)) return;
    if (requestedMedia === "manga" && mangaWatchlist.some((item) => item.mal_id === editId)) {
      setTrackerEditing(false);
      setExpandedTracker(`manga-${editId}`);
      return;
    }
    if (watchlist.some((item) => item.mal_id === editId)) {
      setMediaTab("anime");
      setTrackerEditing(false);
      setExpandedTracker(`anime-${editId}`);
    }
  }, [searchParams, watchlist, mangaWatchlist]);

  const closeTracker = () => {
    setExpandedTracker(null);
    setTrackerEditing(false);
    if (searchParams.has("edit")) {
      const next = new URLSearchParams(searchParams);
      next.delete("edit");
      setSearchParams(next, { replace: true });
    }
  };

  useEffect(() => {
    if (!expandedTracker) return;
    const releaseScrollLock = acquireBodyScrollLock();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeTracker();
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      releaseScrollLock();
      document.removeEventListener("keydown", handleEscape);
    };
  }, [expandedTracker]);

  useEffect(() => {
    if (!currentUser) {
      setReviewedAnimeIds(new Set());
      return;
    }
    const reviewsQuery = query(
      collection(db, "reviews"),
      where("userId", "==", currentUser.uid),
    );
    return onSnapshot(
      reviewsQuery,
      (snapshot) => {
        setReviewedAnimeIds(
          new Set(
            snapshot.docs
              .map((entry) => Number(entry.data().animeId))
              .filter(Number.isFinite),
          ),
        );
      },
      () => setReviewedAnimeIds(new Set()),
    );
  }, [currentUser]);

  useEffect(() => {
    if (!addModalOpen) {
      setAddResults([]);
      return;
    }
    let current = true;
    const timer = window.setTimeout(
      async () => {
        setAddLoading(true);
        try {
          const query = addQuery.trim();
          const existing = mediaTab === "anime" ? watchlist : mangaWatchlist;
          const existingIds = new Set(existing.map((item) => item.mal_id));
          const tasteGenres = new Set(
            existing.flatMap((item: any) =>
              (item.genres || [])
                .map((genre: any) =>
                  typeof genre === "string" ? genre : genre?.name,
                )
                .filter(Boolean),
            ),
          );
          const rawResults =
            query.length >= 1
              ? mediaTab === "anime"
                ? await searchAnime(query, 16)
                : await searchManga(query, 16)
              : mediaTab === "anime"
                ? (await getPopularAnime(30, 1)).media
                : (await getPopularManga(1, 30, "POPULARITY_DESC")).media;
          const results = (Array.isArray(rawResults) ? rawResults : [])
            .filter((item) => !existingIds.has(item.mal_id))
            .sort((a, b) => {
              if (query.length >= 1) return 0;
              const affinity = (item: any) =>
                (item.genres || []).filter((genre: any) =>
                  tasteGenres.has(
                    typeof genre === "string" ? genre : genre?.name,
                  ),
                ).length;
              return (
                affinity(b) - affinity(a) ||
                Number(b.score || 0) - Number(a.score || 0)
              );
            })
            .slice(0, 12);
          if (current) setAddResults(results);
        } catch {
          if (current) setAddResults([]);
        } finally {
          if (current) setAddLoading(false);
        }
      },
      addQuery.trim().length >= 1 ? 300 : 0,
    );
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [addModalOpen, addQuery, mediaTab, watchlist, mangaWatchlist]);

  const animeRank = useMemo(
    () =>
      new Map(
        sortTrackedItems(watchlist, "anime")
          .map((item, index) => [item.mal_id, index + 1]),
      ),
    [watchlist],
  );
  const mangaRank = useMemo(
    () =>
      new Map(
        sortTrackedItems(mangaWatchlist, "manga")
          .map((item, index) => [item.mal_id, index + 1]),
      ),
    [mangaWatchlist],
  );
  const reviewCandidates = useMemo(
    () =>
      watchlist.filter((item) => {
        const finishedEpisodes = Boolean(
          item.episodes && Number(item.progress) >= Number(item.episodes),
        );
        return (
          (item.status === "Completed" ||
            item.status === "Dropped" ||
            item.status === "On-Hold" ||
            finishedEpisodes) &&
          !reviewedAnimeIds.has(Number(item.mal_id))
        );
      }),
    [watchlist, reviewedAnimeIds],
  );

  useEffect(() => {
    if (!mergeFranchises || !watchlist.length) {
      setFranchiseGroups([]);
      return;
    }
    let active = true;
    setFranchiseLoading(true);
    getFranchiseGroups(watchlist.map((item) => item.mal_id))
      .then((groups: any[]) => {
        if (active) setFranchiseGroups(groups || []);
      })
      .catch(() => {
        if (active) setFranchiseGroups([]);
      })
      .finally(() => {
        if (active) setFranchiseLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mergeFranchises, watchlist]);

  const mergedWatchlist = useMemo(() => {
    const searched = sortTrackedItems(
      watchlist.filter((item) => matchesWatchlistSearch(item, listQuery)),
      "anime",
    );
    const source =
      activeFilter === "All"
        ? searched
        : searched.filter(
            (item) => (item.status || "Plan to Watch") === activeFilter,
          );
    if (!mergeFranchises) return [];
    const used = new Set<number>();
    const combined = franchiseGroups
      .map((group) => {
        const members = source.filter((item) =>
          group.memberIds?.includes(item.mal_id),
        );
        if (!members.length) return null;
        members.forEach((item) => used.add(item.mal_id));
        const startDates = members
          .map((item) => item.startDate)
          .filter(Boolean)
          .sort();
        const endDates = members
          .map((item) => item.endDate)
          .filter(Boolean)
          .sort();
        const notes = members
          .flatMap((item) =>
            (Array.isArray(item.progressNotes) ? item.progressNotes : []).map((entry) => ({
              title: item.title,
              note: entry.note,
              progress: Number(entry.progress || 0),
              createdAt: entry.createdAt || "",
              unit: "Episode",
            })),
          )
          .sort((a, b) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || ""));
        const statuses = [
          ...new Set(members.map((item) => item.status || "Plan to Watch")),
        ];
        return {
          ...members[0],
          mal_id: group.mal_id,
          title: group.title,
          image_url: group.images?.jpg?.large_image_url || members[0].image_url,
          score: group.score,
          userScore: members.some((item) => Number(item.userScore) > 0)
            ? members.reduce(
                (sum, item) => sum + Number(item.userScore || 0),
                0,
              ) / members.filter((item) => Number(item.userScore) > 0).length
            : 0,
          episodes: members.reduce(
            (sum, item) => sum + Number(item.episodes || 0),
            0,
          ),
          progress: members.reduce(
            (sum, item) => sum + Number(item.progress || 0),
            0,
          ),
          startDate: startDates[0] || "",
          endDate: endDates[endDates.length - 1] || "",
          status: statuses.length === 1 ? statuses[0] : "Mixed statuses",
          notes,
          members,
        };
      })
      .filter(Boolean) as any[];
    source
      .filter((item) => !used.has(item.mal_id))
      .forEach((item) =>
        combined.push({
          ...item,
          notes: (Array.isArray(item.progressNotes) ? item.progressNotes : [])
            .map((entry) => ({
              title: item.title,
              note: entry.note,
              progress: Number(entry.progress || 0),
              createdAt: entry.createdAt || "",
              unit: "Episode",
            }))
            .sort((a, b) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "")),
          members: [item],
        }),
      );
    return sortByWatchlistMode(combined, sortMode, "anime");
  }, [activeFilter, franchiseGroups, listQuery, mergeFranchises, sortMode, watchlist]);

  const filteredItems = useMemo(
    () =>
      sortByWatchlistMode(
        watchlist.filter(
          (item) =>
            (activeFilter === "All" || (item.status || "Plan to Watch") === activeFilter) &&
            matchesWatchlistSearch(item, listQuery),
        ),
        sortMode,
        "anime",
      ),
    [activeFilter, listQuery, sortMode, watchlist],
  );
  const filteredMangaItems = useMemo(
    () =>
      sortByWatchlistMode(
        mangaWatchlist.filter(
          (item) =>
            (activeMangaFilter === "All" || (item.status || "Plan to Read") === activeMangaFilter) &&
            matchesWatchlistSearch(item, listQuery),
        ),
        sortMode,
        "manga",
      ),
    [activeMangaFilter, listQuery, mangaWatchlist, sortMode],
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <SEO
          title="My Watchlist - Anime Tracker & History"
          description="Track your personal anime watchlist, manage watching status, and save your progress across devices on Anime Helix."
          keywords="anime watchlist, anime tracker, anime watch progress, Anime Helix"
          url="https://animehelix.web.app/watchlist"
          noIndex
        />
        <SignedOutGate
          icon={<ListTodo size={28} />}
          title="My Anime & Manga Watchlist"
          description="Track episodes and chapters, organize watching states, log scene memories, and view your color-coded timeline across devices."
          ctaLabel="Sign In to View Watchlist"
          onSignIn={() => setAuthModalOpen(true)}
          features={[
            {
              icon: <PlayCircle size={14} />,
              title: "Status & Progress",
              description: "Color-coded Watching, Caught Up, Completed, On-Hold, and Dropped tracking.",
            },
            {
              icon: <NotebookPen size={14} />,
              title: "Episode Memories",
              description: "Timestamped notes, personal ratings, and full story roadmaps per title.",
            },
            {
              icon: <Share2 size={14} />,
              title: "Shareable Lists",
              description: "Create clean privacy-safe public watchlist links anytime.",
            },
          ]}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
        <Footer />
      </div>
    );
  }

  const sharedItems: (WatchlistItem | MangaWatchlistItem)[] = sortSharedListItems(
    mediaTab === "manga" ? mangaWatchlist : watchlist,
    mediaTab,
  );
  const sharedListLabel =
    mediaTab === "manga" ? "Manga Reading List" : "Anime Watchlist";

  const createSharedPageUrl = () => {
    const payload = createSharedListPayload(sharedItems, mediaTab, publicShareOwner);
    return `${window.location.origin}/shared-list#${encodeSharedList(payload)}`;
  };

  const handleOpenSharedPage = () => {
    const url = createSharedPageUrl();
    if (url.length > 120000) {
      toast.error("This list is too large for a private share link.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSharePage = async () => {
    const url = createSharedPageUrl();
    if (url.length > 120000) {
      toast.error("This list is too large for a private share link.");
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: `My ${sharedListLabel}`, text: `${sharedItems.length} titles from Anime Helix`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Private share link copied!");
      }
    } catch {
      // Closing the native share sheet is not an error.
    }
  };

  const handleCopyText = () => {
    const text = sharedItems
      .map(
        (item, i) =>
          `${i + 1}. ${item.title || item.title_english} [${item.status || (mediaTab === "manga" ? "Plan to Read" : "Plan to Watch")}] · Your score: ${personalScoreLabel(item.userScore)}`,
      )
      .join("\n");
    navigator.clipboard.writeText(
      `⭐ My ${sharedListLabel} (${sharedItems.length} titles):\n\n${text}`,
    );
    setCopied(true);
    toast.success("Watchlist copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const trackerMediaType = expandedTracker?.startsWith("manga-")
    ? "manga"
    : "anime";
  const trackerKeyParts = expandedTracker?.split("-") || [];
  const trackerItemId = Number(trackerKeyParts[trackerKeyParts.length - 1]);
  const trackerItem = expandedTracker
    ? (trackerMediaType === "manga" ? mangaWatchlist : watchlist).find(
        (item) => item.mal_id === trackerItemId,
      )
    : undefined;

  return (
    <div className="min-h-screen flex flex-col">
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-12 space-y-6 sm:space-y-8 w-full flex-1">
        <SEO
          title="My Watchlist - Anime Tracker & History"
          description="Track your personal anime watchlist, manage watching status, and save your progress across devices on Anime Helix."
          keywords="anime watchlist, anime tracker, anime watch progress, Anime Helix"
          url="https://animehelix.web.app/watchlist"
          noIndex
        />
        <div className="liquid-glass rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap min-w-0">
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-[#ffd700]/35 bg-[#ffd700]/12 text-[#ffd700]">
              <ListTodo size={20} />
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold font-montserrat text-white">
              My Watchlist
            </h1>
            <span className="text-xs font-bold text-neutral-300 bg-white/5 border border-white/10 px-3 py-1 rounded-full whitespace-nowrap">
              {mediaTab === "anime"
                ? `${watchlist.length} Anime`
                : `${mangaWatchlist.length} Manga`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <AnimatedTabs<"anime" | "manga">
              layoutId="watchlist-media-tabs"
              variant="pill"
              ariaLabel="Choose watchlist type"
              activeId={mediaTab}
              onChange={(nextTab) => {
                setMediaTab(nextTab);
                setListQuery("");
              }}
              tabs={[
                { id: "anime", label: "Anime" },
                { id: "manga", label: "Manga" },
              ]}
            />
            <SakugaButton
              effect="slash"
              onClick={() => {
                setAddQuery("");
                setAddResults([]);
                setAddModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs"
            >
              <Plus size={15} /> Add {mediaTab === "anime" ? "Anime" : "Manga"}
            </SakugaButton>
            <button
              onClick={() => setShareModalOpen(true)}
              data-sakuga="impact"
              className="sakuga-shine inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ffd700]/15 hover:bg-[#ffd700] border border-[#ffd700]/40 text-[#ffd700] hover:text-black font-montserrat font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer shadow-sm"
            >
              <Share2 size={15} />
              <span>Share Watchlist</span>
            </button>
            <button
              aria-pressed={trashOpen}
              onClick={() => setTrashOpen((open) => !open)}
              className={`watchlist-trash-toggle ${trashOpen ? "is-active" : ""}`}
            >
              <Trash2 size={14} />
              <span>Trash</span>
              <span
                className="watchlist-trash-toggle__count"
                aria-label={`${deletedItems.length} recently removed titles`}
              >
                {deletedItems.length}
              </span>
            </button>
          </div>
        </div>

        {trashOpen && (
          <section
            className="watchlist-trash"
            aria-labelledby="watchlist-trash-title"
          >
            <div className="watchlist-trash__header">
              <div>
                <span>
                  <Clock3 size={13} /> Recovery
                </span>
                <h2 id="watchlist-trash-title">Recently removed</h2>
                <p>Titles stay here for five days before automatic cleanup.</p>
              </div>
              {deletedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Permanently delete every item in Trash? This cannot be undone.",
                      )
                    )
                      void emptyTrash();
                  }}
                >
                  <Trash2 size={13} /> Empty Trash
                </button>
              )}
            </div>
            {deletedItems.length > 0 ? (
              <div className="watchlist-trash__list">
                {deletedItems.map((item) => {
                  const daysLeft = Math.max(
                    1,
                    Math.ceil(
                      (deletedDateMillis(item.purgeAfter) - Date.now()) /
                        86400000,
                    ),
                  );
                  return (
                    <article key={item.originalKey}>
                      <ProgressiveImage
                        src={item.image_url || item.image}
                        alt=""
                        wrapperClassName="watchlist-trash__cover"
                        className="h-full w-full object-cover"
                      />
                      <div>
                        <strong>{item.title}</strong>
                        <span>
                          {daysLeft} {daysLeft === 1 ? "day" : "days"} left
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => restoreDeletedItem(item.originalKey)}
                      >
                        <RotateCcw size={13} /> Restore
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        aria-label={`Permanently delete ${item.title}`}
                        onClick={() => {
                          if (
                            window.confirm(`Permanently delete ${item.title}?`)
                          )
                            void permanentlyDeleteItem(item.originalKey);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="watchlist-trash__empty">Trash is empty.</p>
            )}
          </section>
        )}

        <section
          className="watchlist-internal-search"
          aria-label={`Search your ${mediaTab} list`}
        >
          <Search size={18} aria-hidden="true" />
          <input
            type="text"
            inputMode="search"
            value={listQuery}
            onChange={(event) => setListQuery(event.target.value)}
            placeholder={`Search your ${mediaTab === "anime" ? "watchlist" : "reading list"}...`}
            aria-label={`Search your ${mediaTab === "anime" ? "anime watchlist" : "manga reading list"}`}
          />
          {listQuery && (
            <button
              type="button"
              onClick={() => setListQuery("")}
              aria-label="Clear watchlist search"
            >
              <X size={16} />
            </button>
          )}
          <span>
            {mediaTab === "anime"
              ? filteredItems.length
              : filteredMangaItems.length}{" "}
            found
          </span>
        </section>

        {mediaTab === "anime" && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="tracker-filters min-w-0">
              {[
                "All",
                "Watching",
                "Caught Up",
                "Plan to Watch",
                "Completed",
                "On-Hold",
                "Dropped",
              ].map((filter) => (
                <button
                  key={filter}
                  data-status={statusToken(filter)}
                  onClick={() => setActiveFilter(filter)}
                  className={activeFilter === filter ? "is-active" : ""}
                >
                  {filter}
                </button>
              ))}
            </div>
            <div className="flex w-full lg:w-auto items-center justify-between sm:justify-end gap-2 flex-wrap flex-shrink-0">
              <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-[140px] sm:min-w-[168px]">
                <ArrowUpDown size={14} className="text-[#ffd700] flex-shrink-0" aria-hidden="true" />
                <AppDropdown
                  ariaLabel="Sort anime watchlist"
                  value={sortMode}
                  onChange={(value) => setSortMode(value as WatchlistSortMode)}
                  options={WATCHLIST_SORT_OPTIONS}
                  className="w-full"
                />
              </div>
              <button
                type="button"
                aria-pressed={mergeFranchises}
                onClick={() => setMergeFranchises((value) => !value)}
                className={`franchise-filter ${mergeFranchises ? "is-active" : ""}`}
              >
                <Layers3 size={13} />
                <span>Franchise view</span>
              </button>
            </div>
          </div>
        )}

        {mediaTab === "manga" && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="tracker-filters min-w-0">
              {[
                "All",
                "Reading",
                "Caught Up",
                "Plan to Read",
                "Completed",
                "On-Hold",
                "Dropped",
              ].map((filter) => (
                <button
                  key={filter}
                  data-status={statusToken(filter)}
                  onClick={() => setActiveMangaFilter(filter)}
                  className={activeMangaFilter === filter ? "is-active" : ""}
                >
                  {filter}
                </button>
              ))}
            </div>
            <div className="flex w-full lg:w-auto items-center justify-end gap-2 flex-shrink-0">
              <div className="flex items-center gap-2 w-full sm:w-auto sm:min-w-[168px]">
                <ArrowUpDown size={14} className="text-[#ffd700] flex-shrink-0" aria-hidden="true" />
                <AppDropdown
                  ariaLabel="Sort manga reading list"
                  value={sortMode}
                  onChange={(value) => setSortMode(value as WatchlistSortMode)}
                  options={WATCHLIST_SORT_OPTIONS}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        )}

        {mediaTab === "anime" && reviewCandidates.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#ffd700]/25 bg-[#ffd700]/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-[#ffd700] text-black">
                <Star size={17} fill="currentColor" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[.08em] text-[#ffd700]">
                  Ready for your rating
                </p>
                <h2 className="mt-1 truncate font-montserrat text-sm font-bold text-white">
                  {reviewCandidates[0].title}
                </h2>
                <p className="mt-1 text-xs text-neutral-400">
                  {reviewCandidates.length} finished or paused{" "}
                  {reviewCandidates.length === 1 ? "show has" : "shows have"} no
                  review yet.
                </p>
              </div>
            </div>
            <Link
              to={`/anime/${reviewCandidates[0].mal_id}?tab=reviews`}
              className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-full bg-[#ffd700] px-4 py-2 text-xs font-bold text-black"
            >
              Review now
            </Link>
          </div>
        )}

        {loading ? (
          <div className="tracker-grid" aria-label="Loading watchlist">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-44 rounded-xl bg-white/[0.05] animate-pulse"
              />
            ))}
          </div>
        ) : mediaTab === "anime" && mergeFranchises ? (
          franchiseLoading ? (
            <div className="tracker-grid">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-44 rounded-xl bg-white/[0.05] animate-pulse"
                />
              ))}
            </div>
          ) : mergedWatchlist.length > 0 ? (
            <div className="tracker-grid">
              {mergedWatchlist.map((item, index) => (
                <article
                  key={`franchise-${item.mal_id}-${index}`}
                  className="tracker-card tracker-franchise-card"
                  data-status={statusToken(item.status)}
                >
                  <span className="tracker-card__rank">#{index + 1}</span>
                  <div className="tracker-card__media">
                    <ProgressiveImage
                      src={item.image_url || item.image}
                      alt={item.title}
                      wrapperClassName="aspect-[2/3] rounded-xl"
                      className="h-full w-full object-cover"
                    />
                    <div className="pt-2">
                      <h3 className="font-montserrat text-xs font-bold text-white line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[9px] text-neutral-500">
                        {item.members.length}{" "}
                        {item.members.length === 1 ? "entry" : "entries"}
                      </p>
                    </div>
                  </div>
                  <div className="tracker-card__content">
                    <div className="tracker-card__summary">
                      <div className="tracker-card__topline">
                        <span>{item.status}</span>
                        <b className={`tracker-card__user-score ${Number(item.userScore) > 0 ? "" : "is-empty"}`} title="Your average personal rating">
                          <Star size={12} fill={Number(item.userScore) > 0 ? "currentColor" : "none"} />
                          {personalScoreLabel(item.userScore)}
                        </b>
                      </div>
                      <p>
                        {item.progress || 0} / {item.episodes || "?"} combined
                        episodes
                      </p>
                      <small>
                        {item.startDate
                          ? `From ${formatDateDDMMYYYY(item.startDate)}`
                          : "No start date"}
                        {item.endDate ? ` · through ${formatDateDDMMYYYY(item.endDate)}` : ""}
                      </small>
                      <div className="tracker-franchise-card__notes">
                        {item.notes.length > 0 && (
                          <>
                          {item.notes.slice(0, 2).map((note: any) => (
                            <span key={`${note.title}-${note.progress}-${note.createdAt}`}>
                              <strong>{note.title} · Episode {note.progress}</strong>
                              <i>{note.note}</i>
                            </span>
                          ))}
                          </>
                        )}
                        <button type="button" onClick={() => openFranchiseMemories(item)} aria-haspopup="dialog">
                          <MessageSquare size={12} />
                          Franchise log ({item.notes.length})
                          {item.notes.length > 2 && <b>+{item.notes.length - 2} more</b>}
                        </button>
                      </div>
                    </div>
                    <div className="tracker-card__actions">
                      <Link to={`/franchise/${item.mal_id}`}>
                        <Layers3 size={13} />
                        View {item.members.length > 1 ? "franchise" : "details"}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-sm text-neutral-500">
              No franchise entries match this filter.
            </div>
          )
        ) : mediaTab === "anime" && filteredItems.length > 0 ? (
          <div className="tracker-grid">
            {filteredItems.map((item, index) => (
              <div
                key={item.mal_id}
                data-status={statusToken(item.status || "Plan to Watch")}
                className="tracker-card"
              >
                <span
                  className="tracker-card__rank"
                  title={sortMode === "status" ? "Order by start date" : "Position in current sort"}
                >
                  #{sortMode === "status" ? animeRank.get(item.mal_id) : index + 1}
                </span>
                <div className="tracker-card__media">
                  <AnimeCard compact anime={item as any} />
                </div>
                <div className="tracker-card__content">
                  <div
                    className="tracker-card__summary"
                    role="link"
                    tabIndex={0}
                    onClick={(event) => {
                      if (!(event.target as HTMLElement).closest("button, a, input, select, textarea"))
                        navigate(`/anime/${item.mal_id}`);
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                        event.preventDefault();
                        navigate(`/anime/${item.mal_id}`);
                      }
                    }}
                  >
                    <div className="tracker-card__topline">
                      <div className="tracker-card__status-group">
                        <span>{item.status || "Plan to Watch"}</span>
                        {item.status === "Watching" && (
                          <button
                            type="button"
                            className={`tracker-card__current-toggle ${item.isCurrent ? "is-current" : ""}`}
                            aria-pressed={Boolean(item.isCurrent)}
                            title={item.isCurrent ? "Remove from the top of your home progress deck" : "Show first in your home progress deck"}
                            onClick={() => void setCurrentAnime(item.isCurrent ? null : item.mal_id)}
                          >
                            <Pin size={11} fill={item.isCurrent ? "currentColor" : "none"} />
                            Current
                          </button>
                        )}
                      </div>
                      <b className={`tracker-card__user-score ${Number(item.userScore) > 0 ? "" : "is-empty"}`} title="Your personal rating">
                        <Star size={12} fill={Number(item.userScore) > 0 ? "currentColor" : "none"} />
                        {personalScoreLabel(item.userScore)}
                      </b>
                    </div>
                    <p>{item.personalNotes ? plainDiaryText(item.personalNotes) : "No personal note yet"}</p>
                    <small>
                      <b className={`tracker-card__progress-tag ${Number(item.episodes) > 0 && Number(item.progress) >= Number(item.episodes) ? "is-complete" : ""}`}>
                        {item.progress || 0}
                        {item.episodes ? ` / ${item.episodes}` : ""} episodes
                      </b>
                      <span>
                        {displayStartDateOf(item)
                          ? `Started ${formatDateDDMMYYYY(displayStartDateOf(item))}`
                          : "Start date not set"}
                        {item.endDate ? ` · Finished ${formatDateDDMMYYYY(item.endDate)}` : ""}
                      </span>
                    </small>
                  </div>
                  <div className="tracker-card__actions">
                    <button type="button" className="is-memory" aria-haspopup="dialog" onClick={() => openSeriesMemories(item, "anime")}>
                      <MessageSquare size={13} />
                      Episode log ({item.progressNotes?.length || 0})
                    </button>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={expandedTracker === `anime-${item.mal_id}`}
                      onClick={() => { setTrackerEditing(false); setExpandedTracker(`anime-${item.mal_id}`); }}
                    >
                      <Maximize2 size={13} />
                      timeline
                    </button>
                    <button
                      type="button"
                      className="is-remove"
                      onClick={() => removeFromWatchlist(item.mal_id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : mediaTab === "manga" && filteredMangaItems.length > 0 ? (
          <div className="tracker-grid">
            {filteredMangaItems.map((item, index) => (
              <div
                key={item.mal_id}
                data-status={statusToken(item.status || "Plan to Read")}
                className="tracker-card"
              >
                <span
                  className="tracker-card__rank"
                  title={sortMode === "status" ? "Order by start date" : "Position in current sort"}
                >
                  #{sortMode === "status" ? mangaRank.get(item.mal_id) : index + 1}
                </span>
                <div className="tracker-card__media">
                  <Link to={`/manga/${item.mal_id}`} className="group block">
                    <ProgressiveImage
                      src={item.image_url || item.image}
                      alt={item.title}
                      wrapperClassName="aspect-[2/3] rounded-xl"
                      className="w-full h-full object-cover group-hover:scale-[1.02]"
                    />
                    <div className="pt-2">
                      <h3 className="font-montserrat font-bold text-xs text-white line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-[10px] text-neutral-400 mt-1">
                        {item.format || "Manga"}
                        {item.chapters ? ` · ${item.chapters} chapters` : ""}
                        {item.score ? ` · ★ ${item.score}` : ""}
                      </p>
                    </div>
                  </Link>
                </div>
                <div className="tracker-card__content">
                  <div
                    className="tracker-card__summary"
                    role="link"
                    tabIndex={0}
                    onClick={(event) => {
                      if (!(event.target as HTMLElement).closest("button, a, input, select, textarea"))
                        navigate(`/manga/${item.mal_id}`);
                    }}
                    onKeyDown={(event) => {
                      if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                        event.preventDefault();
                        navigate(`/manga/${item.mal_id}`);
                      }
                    }}
                  >
                    <div className="tracker-card__topline">
                      <span>{item.status || "Plan to Read"}</span>
                      <b className={`tracker-card__user-score ${Number(item.userScore) > 0 ? "" : "is-empty"}`} title="Your personal rating">
                        <Star size={12} fill={Number(item.userScore) > 0 ? "currentColor" : "none"} />
                        {personalScoreLabel(item.userScore)}
                      </b>
                    </div>
                    <p>{item.personalNotes ? plainDiaryText(item.personalNotes) : "No personal note yet"}</p>
                    <small>
                      <b className={`tracker-card__progress-tag ${Number(item.chapters) > 0 && Number(item.progress) >= Number(item.chapters) ? "is-complete" : ""}`}>
                        {item.progress || 0}
                        {item.chapters ? ` / ${item.chapters}` : ""} chapters
                      </b>
                      <span>
                        {displayStartDateOf(item)
                          ? `Started ${formatDateDDMMYYYY(displayStartDateOf(item))}`
                          : "Start date not set"}
                        {item.endDate ? ` · Finished ${formatDateDDMMYYYY(item.endDate)}` : ""}
                      </span>
                    </small>
                  </div>
                  <div className="tracker-card__actions">
                    <button type="button" className="is-memory" aria-haspopup="dialog" onClick={() => openSeriesMemories(item, "manga")}>
                      <MessageSquare size={13} />
                      Chapter log ({item.progressNotes?.length || 0})
                    </button>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={expandedTracker === `manga-${item.mal_id}`}
                      onClick={() => { setTrackerEditing(false); setExpandedTracker(`manga-${item.mal_id}`); }}
                    >
                      <Maximize2 size={13} />
                      timeline
                    </button>
                    <button
                      type="button"
                      className="is-remove"
                      onClick={() => removeMangaFromWatchlist(item.mal_id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-neutral-900/40 rounded-2xl border border-white/5 space-y-2">
            <p className="font-montserrat font-bold text-lg text-white">
              {listQuery ? `No ${mediaTab} matches “${listQuery}”` : `No ${mediaTab} in this list`}
            </p>
            <p className="text-xs text-neutral-400">
              {listQuery ? "Try another title, note, genre, or status." : <>Use “Add {mediaTab === "anime" ? "Anime" : "Manga"}” to search and start tracking.</>}
            </p>
          </div>
        )}

        {addModalOpen && (
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/80 p-4"
            onMouseDown={() => setAddModalOpen(false)}
          >
            <div
              className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#17171d] p-5 shadow-2xl"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-montserrat font-bold text-xl text-white">
                    Add {mediaTab === "anime" ? "Anime" : "Manga"}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1">
                    Search for a title or pick from recommendations made for
                    your list.
                  </p>
                </div>
                <button
                  onClick={() => setAddModalOpen(false)}
                  className="p-2 text-neutral-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"
                />
                <input
                  autoFocus
                  value={addQuery}
                  onChange={(event) => setAddQuery(event.target.value)}
                  placeholder={`Search ${mediaTab} titles...`}
                  className="w-full rounded-xl border border-white/15 bg-black/30 py-3 pl-10 pr-11 text-sm text-white outline-none focus:border-[#ffd700]"
                />
                {addQuery && (
                  <button
                    type="button"
                    onClick={() => setAddQuery("")}
                    aria-label={`Clear ${mediaTab} search`}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <div className="mt-4 max-h-[55vh] overflow-y-auto space-y-2 pr-1">
                {!addLoading &&
                  addQuery.trim().length < 1 &&
                  addResults.length > 0 && (
                    <p className="px-1 pb-1 text-[11px] font-bold uppercase tracking-wide text-[#ffd700]">
                      Recommended for you
                    </p>
                  )}
                {addLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-20 rounded-xl bg-white/5 animate-pulse"
                      />
                    ))
                  : addResults.map((item) => {
                      const alreadyAdded =
                        mediaTab === "anime"
                          ? watchlist.some(
                              (entry) => entry.mal_id === item.mal_id,
                            )
                          : mangaWatchlist.some(
                              (entry) => entry.mal_id === item.mal_id,
                            );
                      return (
                        <div
                          key={item.mal_id}
                          className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
                        >
                          <ProgressiveImage
                            src={item.images?.jpg?.image_url}
                            alt=""
                            wrapperClassName="w-12 h-16 rounded-lg flex-shrink-0"
                            className="w-full h-full object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-bold text-white">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs text-neutral-400">
                              {item.format || item.type || mediaTab}
                              {item.score ? ` • ★ ${item.score}` : ""}
                            </p>
                          </div>
                          <button
                            disabled={alreadyAdded || addingId === item.mal_id}
                            aria-label={
                              alreadyAdded
                                ? `${item.title} is already tracked`
                                : `Add ${item.title}`
                            }
                            onClick={async () => {
                              setAddingId(item.mal_id);
                              try {
                                if (mediaTab === "anime")
                                  await addToWatchlist(item);
                                else await addMangaToWatchlist(item);
                              } finally {
                                setAddingId(null);
                              }
                            }}
                            className={`rounded-full px-3 py-2 text-xs font-bold ${alreadyAdded ? "bg-emerald-500/15 text-emerald-300" : "bg-[#ffd700] text-black"} disabled:cursor-default disabled:opacity-70`}
                          >
                            {alreadyAdded ? (
                              <Check size={14} />
                            ) : addingId === item.mal_id ? (
                              <RaijinSpinner size={16} />
                            ) : (
                              <Plus size={14} />
                            )}
                          </button>
                        </div>
                      );
                    })}
                {!addLoading &&
                  addQuery.trim().length >= 1 &&
                  addResults.length === 0 && (
                    <p className="py-8 text-center text-sm text-neutral-500">
                      No matches found.
                    </p>
                  )}
              </div>
            </div>
          </div>
        )}

        {memoryLog && activeLogTargets.length > 0 &&
          createPortal(
            <ProgressLogDialog
              title={memoryLog.title}
              targets={activeLogTargets}
              onClose={() => setMemoryLog(null)}
              onUpdate={async (target, progressNotes, progress) => {
                if (target.mediaType === "manga")
                  await updateMangaWatchlistEntry(target.id, { progressNotes, progress });
                else
                  await updateWatchlistEntry(target.id, { progressNotes, progress });
              }}
              onPersonalNoteUpdate={async (target, personalNotes) => {
                if (target.mediaType === "manga")
                  await updateMangaWatchlistEntry(target.id, { personalNotes });
                else
                  await updateWatchlistEntry(target.id, { personalNotes });
              }}
            />,
            document.body,
          )}

        {trackerItem &&
          createPortal(
            <div
              className="tracker-editor-modal__backdrop"
              role="presentation"
              onMouseDown={closeTracker}
            >
              <section
                className="tracker-editor-modal"
                data-status={statusToken(
                  trackerItem.status ||
                    (trackerMediaType === "manga" ? "Plan to Read" : "Plan to Watch"),
                )}
                role="dialog"
                aria-modal="true"
                aria-labelledby="tracker-editor-title"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <header className="tracker-editor-modal__header">
                  <ProgressiveImage
                    src={
                      (trackerItem as any).image_url ||
                      (trackerItem as any).image
                    }
                    alt=""
                    wrapperClassName="tracker-editor-modal__cover"
                    className="h-full w-full object-cover"
                  />
                  <div>
                    <span>
                      {trackerMediaType === "manga"
                        ? "Reading tracker"
                        : "Anime tracker"}
                    </span>
                    <h2 id="tracker-editor-title">{trackerItem.title}</h2>
                    <p>
                      {trackerEditing
                        ? "Change status, progress, dates, score, and your private note."
                        : "Your progress, memories, and dates in one timeline."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeTracker}
                    aria-label="Close tracker editor"
                  >
                    <X size={19} />
                  </button>
                </header>
                {trackerEditing ? <TrackerFields
                  key={expandedTracker}
                  mediaType={trackerMediaType}
                  item={trackerItem}
                  onCancel={closeTracker}
                  onSave={async (updates) => {
                    if (trackerMediaType === "manga")
                      await updateMangaWatchlistEntry(
                        trackerItem.mal_id,
                        updates as any,
                      );
                    else
                      await updateWatchlistEntry(
                        trackerItem.mal_id,
                        updates as any,
                      );
                    setTrackerEditing(false);
                  }}
                /> : <div
                  className="tracker-timeline-view"
                  data-status={statusToken(
                    trackerItem.status ||
                      (trackerMediaType === "manga" ? "Plan to Read" : "Plan to Watch"),
                  )}
                >
                  <div className="tracker-timeline-view__summary">
                    <div className="is-status"><PlayCircle size={18} /><span>Status</span><strong>{trackerItem.status || (trackerMediaType === "manga" ? "Plan to Read" : "Plan to Watch")}</strong></div>
                    <div><Layers3 size={18} /><span>Progress</span><strong>{Number(trackerItem.progress || 0)}{trackerMediaType === "manga" ? (Number((trackerItem as MangaWatchlistItem).chapters || 0) > 0 ? ` / ${(trackerItem as MangaWatchlistItem).chapters}` : "") : (Number(trackerItem.episodes || 0) > 0 ? ` / ${trackerItem.episodes}` : "")}</strong></div>
                    <div><Star size={18} /><span>Your score</span><strong>{personalScoreLabel(trackerItem.userScore)}</strong></div>
                  </div>

                  <section className="tracker-timeline-view__journey" aria-label="Tracking timeline">
                    <div className="tracker-timeline-view__roadmap-title">
                      <span>Journey timeline</span>
                      <small>Chronological milestones, status changes & saved memories</small>
                    </div>
                    <article className="is-added">
                      <i><Flag size={14} /></i>
                      <div>
                        <span>Added to library</span>
                        <strong>{trackerItem.addedAt ? formatDateDDMMYYYY(trackerItem.addedAt) : "Saved earlier"}</strong>
                      </div>
                    </article>
                    {trackerItem.startDate && <article className="is-started">
                      <i><PlayCircle size={14} /></i>
                      <div>
                        <span>{trackerMediaType === "manga" ? "Started reading" : "Started watching"}</span>
                        <strong>{formatDateDDMMYYYY(trackerItem.startDate)}</strong>
                      </div>
                    </article>}
                    {[...(trackerItem.progressNotes || [])]
                      .sort((left, right) => Date.parse(left.createdAt || "") - Date.parse(right.createdAt || ""))
                      .map((entry, index) => <article key={entry.id || `${entry.createdAt}-${index}`} className="is-memory">
                        <i><MessageSquare size={14} /></i>
                        <div>
                          <span>{/movie|film/i.test(String(trackerItem.type || "")) ? "Movie memory" : `${trackerMediaType === "manga" ? "Chapter" : "Episode"} ${entry.progress}`}</span>
                          <strong>{entry.createdAt ? formatDateDDMMYYYY(entry.createdAt) : "Saved earlier"}</strong>
                          <p>{plainDiaryText(entry.note)}</p>
                        </div>
                      </article>)}
                    <article className="is-status-state">
                      <i><Clock3 size={14} /></i>
                      <div>
                        <span>Status: {trackerItem.status || (trackerMediaType === "manga" ? "Plan to Read" : "Plan to Watch")}</span>
                        <strong>{trackerItem.updatedAt ? `Updated ${formatDateDDMMYYYY(trackerItem.updatedAt)}` : "Active status"}</strong>
                      </div>
                    </article>
                    {trackerItem.endDate && <article className="is-completed">
                      <i><Check size={14} /></i>
                      <div>
                        <span>Completed</span>
                        <strong>{formatDateDDMMYYYY(trackerItem.endDate)}</strong>
                      </div>
                    </article>}
                  </section>

                  {trackerItem.personalNotes && <section className="tracker-timeline-view__afterthought">
                    <BookOpen size={17} />
                    <div><span>After-thought</span><p>{plainDiaryText(trackerItem.personalNotes)}</p></div>
                  </section>}

                  <footer className="tracker-timeline-view__footer">
                    <button
                      type="button"
                      className="tracker-timeline-view__action-secondary"
                      aria-haspopup="dialog"
                      onClick={() => {
                        setExpandedTracker(null);
                        setTrackerEditing(false);
                        openSeriesMemories(trackerItem, trackerMediaType);
                      }}
                    >
                      <MessageSquare size={14} />
                      <span>{trackerMediaType === "manga" ? "Open chapter log" : "Open episode log"} ({trackerItem.progressNotes?.length || 0})</span>
                    </button>
                    <Link
                      to={`/${trackerMediaType}/${trackerItem.mal_id}`}
                      className="tracker-timeline-view__action-secondary"
                    >
                      <span>Open title</span>
                      <ExternalLink size={13} />
                    </Link>
                    <button
                      type="button"
                      className="tracker-timeline-view__action-primary"
                      onClick={() => setTrackerEditing(true)}
                    >
                      <Pencil size={13} />
                      <span>Edit details</span>
                    </button>
                  </footer>
                </div>}
              </section>
            </div>,
            document.body,
          )}

        {/* Share Modal (portaled cleanly above Nav) */}
        {shareModalOpen &&
          createPortal(
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[99990] flex items-center justify-center p-4 pt-20 sm:pt-4">
              <div className="bg-[#18181b] border border-[#ffd700]/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-montserrat font-bold text-lg text-[#ffd700] flex items-center gap-2">
                    <Share2 size={18} />
                    <span>Share Your Watchlist</span>
                  </h3>
                  <button
                    onClick={() => setShareModalOpen(false)}
                    className="text-neutral-400 hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  Share a privacy-safe page containing only titles, progress,
                  status and scores. Notes and account details stay private.
                </p>

                <div className="space-y-3">
                  <button
                    onClick={handleOpenSharedPage}
                    className="w-full flex items-center justify-between p-3.5 bg-white/5 hover:bg-[#ffd700]/10 border border-white/10 hover:border-[#ffd700] rounded-xl text-white hover:text-[#ffd700] font-montserrat font-bold text-sm transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <ExternalLink size={16} />
                      <span>Open Shared Page</span>
                    </span>
                    <span className="text-xs text-neutral-400">Private route</span>
                  </button>

                  <button
                    onClick={() => void handleSharePage()}
                    className="w-full flex items-center justify-between p-3.5 bg-white/5 hover:bg-[#ffd700]/10 border border-white/10 hover:border-[#ffd700] rounded-xl text-white hover:text-[#ffd700] font-montserrat font-bold text-sm transition-all cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Share2 size={16} />
                      <span>Share Page</span>
                    </span>
                    <span className="text-xs text-neutral-400">Link or app</span>
                  </button>

                  <button
                    onClick={handleCopyText}
                    className="w-full flex items-center justify-between p-3.5 bg-[#ffd700] hover:bg-[#ffea00] text-black font-montserrat font-bold text-sm rounded-xl transition-all cursor-pointer shadow-lg"
                  >
                    <span className="flex items-center gap-2.5">
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      <span>
                        {copied ? "Copied to Clipboard!" : "Copy List as Text"}
                      </span>
                    </span>
                    <span className="text-xs opacity-75">
                      {sharedItems.length} items
                    </span>
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </main>
      <Footer />
    </div>
  );
};

export default Watchlist;
