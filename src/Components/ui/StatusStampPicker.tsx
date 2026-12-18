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
}

const ANIME_STATUSES: StatusOption[] = [
  { value: "Watching", label: "Watching", icon: PlayCircle },
  { value: "Plan to Watch", label: "Plan to Watch", icon: Clock },
  { value: "Caught Up", label: "Caught Up", icon: Radio },
  { value: "Completed", label: "Completed", icon: CheckCircle2 },
  { value: "On-Hold", label: "On Hold", icon: PauseCircle },
  { value: "Dropped", label: "Dropped", icon: XCircle },
];

const MANGA_STATUSES: StatusOption[] = [
  { value: "Reading", label: "Reading", icon: BookOpen },
  { value: "Plan to Read", label: "Plan to Read", icon: Clock },
  { value: "Caught Up", label: "Caught Up", icon: Radio },
  { value: "Completed", label: "Completed", icon: CheckCircle2 },
  { value: "On-Hold", label: "On Hold", icon: PauseCircle },
  { value: "Dropped", label: "Dropped", icon: XCircle },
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
 * Clean single-accent, borderless status pills using frosted surfaces.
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
                ? "text-black"
                : "bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white"
            }`}
            style={
              active
                ? { background: "var(--helix-active-accent, #ffd700)" }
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
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-neutral-400 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
          aria-label="Remove from list"
          title="Remove from list"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
};

export default StatusStampPicker;
