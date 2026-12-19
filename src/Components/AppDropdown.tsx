import React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface DropdownOption {
  value: string;
  label: string;
  tone?: "default" | "danger";
}

interface AppDropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

/**
 * Portaled accessible dropdown so menus NEVER clip behind cards,
 * overflow:hidden wrappers, or backdrop-filter stacking contexts.
 */
const AppDropdown: React.FC<AppDropdownProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Choose",
  disabled = false,
  className = "",
}) => {
  const [open, setOpen] = React.useState(false);
  const [coords, setCoords] = React.useState<MenuCoords | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  const updateCoords = React.useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estimatedHeight = Math.min(280, options.length * 38 + 12);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const width = Math.max(rect.width, 168);
    const clampedLeft = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - width - 8),
    );
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      width,
      openUp,
    });
  }, [options.length]);

  React.useEffect(() => {
    if (!open) return;
    updateCoords();

    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOnScrollOrResize = () => setOpen(false);

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    window.addEventListener("resize", closeOnScrollOrResize, { passive: true });
    window.addEventListener("scroll", closeOnScrollOrResize, { passive: true, capture: true });
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
      window.removeEventListener("resize", closeOnScrollOrResize);
      window.removeEventListener("scroll", closeOnScrollOrResize, { capture: true });
    };
  }, [open, updateCoords]);

  const menu =
    open && coords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            className="app-dropdown__menu helix-dropdown-menu helix-dropdown-portal"
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              minWidth: `${coords.width}px`,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
              zIndex: 99990,
            }}
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                data-tone={option.tone || "default"}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && <Check size={14} />}
              </button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`app-dropdown ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="helix-dropdown-trigger"
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <ChevronDown
          size={14}
          className={open ? "rotate-180 transition-transform duration-150" : "transition-transform duration-150"}
        />
      </button>
      {menu}
    </div>
  );
};

export default AppDropdown;
