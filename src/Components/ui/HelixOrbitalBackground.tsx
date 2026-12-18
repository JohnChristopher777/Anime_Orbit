import React from "react";
import { useCachedArtUrls } from "../../utils/cachedMediaArt";

const SPARKLES = [
  { left: "8%", top: "18%", size: 3, delay: "0s", dur: "4.6s" },
  { left: "16%", top: "64%", size: 2, delay: "1.1s", dur: "5.2s" },
  { left: "24%", top: "32%", size: 4, delay: "0.4s", dur: "6.0s" },
  { left: "44%", top: "14%", size: 3, delay: "0.8s", dur: "5.5s" },
  { left: "63%", top: "24%", size: 3, delay: "0.2s", dur: "4.9s" },
  { left: "72%", top: "68%", size: 4, delay: "1.4s", dur: "5.8s" },
  { left: "81%", top: "36%", size: 2, delay: "2.2s", dur: "5.1s" },
  { left: "89%", top: "74%", size: 3, delay: "0.6s", dur: "6.4s" },
  { left: "12%", top: "88%", size: 3, delay: "2.5s", dur: "5.7s" },
  { left: "48%", top: "84%", size: 2, delay: "1.2s", dur: "5.3s" },
  { left: "76%", top: "12%", size: 3, delay: "0.9s", dur: "6.1s" },
  { left: "29%", top: "48%", size: 2, delay: "1.7s", dur: "4.7s" },
];

const EDGE_SLOTS = [
  "helix-edge-art helix-edge-art--tl",
  "helix-edge-art helix-edge-art--tr",
  "helix-edge-art helix-edge-art--bl",
  "helix-edge-art helix-edge-art--br",
  "helix-edge-art helix-edge-art--ml",
  "helix-edge-art helix-edge-art--mr",
];

/**
 * Dynamic Ambient Backdrop for Anime Helix:
 * - Zero extra network requests: reuses already-loaded cached anime/manga art around viewport edges
 * - React Bits Aurora-inspired flowing ambient wash tuned to active page theme
 * - Subtle 3D orbital rings + perspective grid floor + edge vignette
 * - Automatically simplified on mobile GPUs for smooth 60fps scrolling
 */
export const HelixOrbitalBackground: React.FC = () => {
  const cachedArt = useCachedArtUrls(6);

  return (
    <div
      className="helix-bg-scene fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Atmospheric Radial Depth Base */}
      <div className="helix-bg-base" />

      {/* React Bits-inspired Aurora Top Flow */}
      <div className="helix-aurora-layer" />

      {/* Dynamic Cached Anime/Manga Artwork Edge Mosaic (fills empty screen margins organically) */}
      {cachedArt.length > 0 && (
        <div className="helix-edge-mosaic">
          {cachedArt.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className={`${EDGE_SLOTS[idx % EDGE_SLOTS.length]} ${idx >= 2 ? "hidden md:block" : ""}`}
            >
              <img src={url} alt="" decoding="async" loading="lazy" />
            </div>
          ))}
        </div>
      )}

      {/* 3D Tilted Orbital Helix Rings */}
      <div className="helix-orbit-stage">
        <div className="helix-orbit-ring helix-orbit-ring--outer">
          <span className="helix-orbit-node" />
          <span className="helix-orbit-node helix-orbit-node--opposite" />
        </div>
        <div className="helix-orbit-ring helix-orbit-ring--inner">
          <span className="helix-orbit-node" />
        </div>
        <div className="helix-orbit-ring helix-orbit-ring--vertical" />
      </div>

      {/* Subtle 3D Perspective Grid Floor */}
      <div className="helix-grid-floor" />

      {/* Diagonal Light Beams */}
      <div className="helix-beam helix-beam--one" />
      <div className="helix-beam helix-beam--two" />
      <div className="helix-beam helix-beam--three" />

      {/* Ambient Twinkling Sparkles */}
      {SPARKLES.map((s, idx) => (
        <span
          key={idx}
          className={`helix-sparkle ${idx >= 6 ? "hidden md:block" : ""}`}
          style={
            {
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
              animationDuration: s.dur,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Edge tint vignette preserving crisp center legibility */}
      <div className="helix-bg-vignette" />
    </div>
  );
};

export default HelixOrbitalBackground;
