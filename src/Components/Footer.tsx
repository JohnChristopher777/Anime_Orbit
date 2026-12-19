import React from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  BookOpen,
  Brain,
  Calendar,
  Compass,
  Flame,
  GitBranch,
  Globe,
  Heart,
  Layers,
  ListTodo,
  MessageCircle,
  User,
} from "lucide-react";
import { SeasonSwitcher } from "./ui/SeasonalAtmosphere";

export const Footer: React.FC = () => {
  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative bg-[#07070c] pt-14 pb-8 px-6 sm:px-10 text-white font-inter mt-auto overflow-hidden">
      <div className="absolute top-0 left-1/4 w-96 h-28 bg-[#ffd700]/[0.07] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 mb-10 relative z-10">
        {/* Col 1: Brand & Tagline */}
        <div className="space-y-3">
          <Link
            to="/"
            onClick={handleScrollTop}
            data-sakuga="slash"
            className="inline-flex items-center gap-1 font-montserrat font-extrabold text-2xl tracking-tight"
          >
            <span className="text-[#ffd700] drop-shadow-[0_0_16px_rgba(255,215,0,0.5)]">
              ANiME
            </span>
            <span className="text-white">Helix</span>
          </Link>
          <p className="text-sm text-neutral-400 leading-relaxed max-w-xs">
            Follow every strand of your anime and manga journey. Track episodes and chapters, keep notes, build tier lists, and join threaded discussions.
          </p>
          <p className="text-xs text-neutral-500">Formerly Anime Orbit.</p>
        </div>

        {/* Col 2: Explore Channels */}
        <div>
          <h4 className="font-montserrat font-bold text-xs text-[#ffd700] uppercase tracking-[0.14em] mb-4 flex items-center gap-2">
            <Compass size={14} />
            <span>Explore</span>
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-300">
            <li>
              <Link to="/popular" onClick={handleScrollTop} className="helix-link">
                <Flame size={13} className="text-[#ffd700]" />
                <span>Popular Anime</span>
              </Link>
            </li>
            <li>
              <Link to="/airing" onClick={handleScrollTop} className="helix-link">
                <Flame size={13} className="text-[#ffd700]" />
                <span>Top Airing Series</span>
              </Link>
            </li>
            <li>
              <Link to="/upcoming" onClick={handleScrollTop} className="helix-link">
                <Calendar size={13} className="text-[#ffd700]" />
                <span>Upcoming Releases</span>
              </Link>
            </li>
            <li>
              <Link to="/genres" onClick={handleScrollTop} className="helix-link">
                <Layers size={13} className="text-[#ffd700]" />
                <span>Genre Explorer</span>
              </Link>
            </li>
            <li>
              <Link to="/franchises" onClick={handleScrollTop} className="helix-link">
                <GitBranch size={13} className="text-[#ffd700]" />
                <span>Franchise Guides</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Personal Hub */}
        <div>
          <h4 className="font-montserrat font-bold text-xs text-[#ffd700] uppercase tracking-[0.14em] mb-4 flex items-center gap-2">
            <User size={14} />
            <span>Personal Hub</span>
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-300">
            <li>
              <Link to="/watchlist" onClick={handleScrollTop} className="helix-link">
                <ListTodo size={13} className="text-[#ffd700]" />
                <span>My Watchlist</span>
              </Link>
            </li>
            <li>
              <Link to="/favourites" onClick={handleScrollTop} className="helix-link">
                <Heart size={13} className="text-[#ffd700]" />
                <span>Favorites & Tier List</span>
              </Link>
            </li>
            <li>
              <Link to="/profile" onClick={handleScrollTop} className="helix-link">
                <User size={13} className="text-[#ffd700]" />
                <span>Profile & Stats</span>
              </Link>
            </li>
            <li>
              <Link to="/about" onClick={handleScrollTop} className="helix-link">
                <Compass size={13} className="text-[#ffd700]" />
                <span>About Anime Helix</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4: Manga & Community */}
        <div>
          <h4 className="font-montserrat font-bold text-xs text-[#ffd700] uppercase tracking-[0.14em] mb-4 flex items-center gap-2">
            <Globe size={14} />
            <span>Manga & Community</span>
          </h4>
          <ul className="space-y-2.5 text-sm text-neutral-300">
            <li>
              <Link to="/manga" onClick={handleScrollTop} className="helix-link">
                <BookOpen size={13} className="text-[#ffd700]" />
                <span>Browse Manga</span>
              </Link>
            </li>
            <li>
              <Link to="/discovery" onClick={handleScrollTop} className="helix-link">
                <Brain size={13} className="text-[#ffd700]" />
                <span>Anime Discovery</span>
              </Link>
            </li>
            <li>
              <Link to="/digest" onClick={handleScrollTop} className="helix-link">
                <Bell size={13} className="text-[#ffd700]" />
                <span>Notifications & Digest</span>
              </Link>
            </li>
            <li>
              <Link to="/community" onClick={handleScrollTop} className="helix-link">
                <Globe size={13} className="text-[#ffd700]" />
                <span>Community Threads</span>
              </Link>
            </li>
            <li>
              <Link to="/community?view=history" onClick={handleScrollTop} className="helix-link">
                <MessageCircle size={13} className="text-[#ffd700]" />
                <span>My Activity</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Interactive Dot-Matrix Halftone Wordmark */}
      <div
        className="max-w-7xl mx-auto pt-4 pb-6 select-none overflow-hidden"
        aria-hidden="true"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
          e.currentTarget.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
        }}
      >
        <div className="helix-dot-brand helix-dot-brand--interactive">ANIME HELIX</div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-white/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-xs text-neutral-500 relative z-10">
        <div>
          © {new Date().getFullYear()}{" "}
          <span className="font-bold text-[#ffd700]">Anime Helix</span> · Artwork and metadata belong to their respective creators.
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <SeasonSwitcher />
          <span className="tracking-widest uppercase text-[10px] text-neutral-600">
            Orbit · Discover · Track · Discuss
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
