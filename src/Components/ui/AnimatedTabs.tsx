import React from "react";
import { motion } from "framer-motion";

export interface AnimatedTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface AnimatedTabsProps<T extends string> {
  tabs: AnimatedTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutId: string;
  variant?: "pill" | "underline";
  ariaLabel?: string;
  className?: string;
}

/**
 * Aceternity-inspired Animated Tabs with Framer Motion layoutId spring indicator.
 * Horizontal scroll on narrow viewports with hidden scrollbar for crisp mobile UX.
 */
export function AnimatedTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId,
  variant = "pill",
  ariaLabel = "Section tabs",
  className = "",
}: AnimatedTabsProps<T>) {
  if (variant === "underline") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-white/10 ${className}`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`relative flex-shrink-0 inline-flex items-center gap-2 px-4 py-3 text-sm font-montserrat font-bold whitespace-nowrap transition-colors ${
                isActive ? "text-[#ffd700]" : "text-neutral-400 hover:text-white"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`inline-grid min-w-[1.35rem] h-[1.35rem] place-items-center rounded-full px-1.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-[#ffd700]/20 text-[#ffd700]"
                      : "bg-white/[0.08] text-neutral-400"
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#ffd700]"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`frosted-liquid no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-montserrat font-bold whitespace-nowrap transition-colors ${
              isActive ? "text-black" : "text-neutral-300 hover:text-white"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 480, damping: 34 }}
                className="absolute inset-0 rounded-full bg-[#ffd700]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`text-[10px] font-bold ${
                    isActive ? "text-black/75" : "text-neutral-500"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default AnimatedTabs;
