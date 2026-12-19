import React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  Radio,
  Trash2,
  XCircle,
} from "lucide-react";

interface StatusOption {
  value: string;
  label: string;
  icon: React.ElementType;
  bg: string;
  ink: string;
}

const ANIME_STATUSES: StatusOption[] = [
  { value: "Watching", label: "Watching", icon: PlayCircle, bg: "#10b981", ink: "#052e16" },
  { value: "Plan to Watch", label: "Plan to Watch", icon: Clock, bg: "#94a3b8", ink: "#0f172a" },
  { value: "Caught Up", label: "Caught Up", icon: Radio, bg: "#38bdf8", ink: "#082f49" },
  { value: "Completed", label: "Completed", icon: CheckCircle2, bg: "#ffd700", ink: "#111111" },
  { value: "On-Hold", label: "On Hold", icon: PauseCircle, bg: "#f59e0b", ink: "#1c1917" },
  { value: "Dropped", label: "Dropped", icon: XCircle, bg: "#f43f5e", ink: "#ffffff" },
];

const MANGA_STATUSES: StatusOption[] = [
  { value: "Reading", label: "Reading", icon: BookOpen, bg: "#10b981", ink: "#052e16" },
  { value: "Plan to Read", label: "Plan to Read", icon: Clock, bg: "#94a3b8", ink: "#0f172a" },
  { value: "Caught Up", label: "Caught Up", icon: Radio, bg: "#38bdf8", ink: "#082f49" },
  { value: "Completed", label: "Completed", icon: CheckCircle2, bg: "#ffd700", ink: "#111111" },
  { value: "On-Hold", label: "On Hold", icon: PauseCircle, bg: "#f59e0b", ink: "#1c1917" },
  { value: "Dropped", label: "Dropped", icon: XCircle, bg: "#f43f5e", ink: "#ffffff" },
];

interface StatusStampPickerProps {
  mediaType?: "anime" | "manga";
  value: string;
  onChange: (nextStatus: string) => void;
  allowRemove?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Semantic color-coded status pills shared across Anime & Manga:
 * Watching/Reading (Emerald), Caught Up (Sky), Completed (Gold),
 * Plan (Slate), On-Hold (Amber), Dropped (Rose).
 */
export const StatusStampPicker: React.FC<StatusStampPickerProps> = ({
  mediaType = "anime",
  value,
  onChange,
  allowRemove = false,
  disabled = false,
  className = "",
}) => {
  const options = mediaType === "manga" ? MANGA_STATUSES : ANIME_STATUSES;

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      role="group"
      aria-label={`Set ${mediaType} status`}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            disabled={disabled}
            whileTap={disabled ? undefined : { scale: 0.94 }}
            data-sakuga={opt.value === "Completed" ? "slash" : "pulse"}
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-montserrat font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
              active
                ? ""
                : "bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white"
            }`}
            style={
              active
                ? { background: opt.bg, color: opt.ink }
                : undefined
            }
          >
            <Icon size={13} strokeWidth={2.2} />
            <span>{opt.label}</span>
          </motion.button>
        );
      })}

      {allowRemove && value && (
        <button
          type="button"
          disabled={disabled}
          data-sakuga="pulse"
          onClick={() => onChange("remove")}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500 px-3 py-1.5 text-xs font-montserrat font-semibold text-rose-200 hover:text-white transition-colors cursor-pointer disabled:opacity-45"
        >
          <Trash2 size={13} />
          <span>Remove</span>
        </button>
      )}
    </div>
  );
};

export default StatusStampPicker;
