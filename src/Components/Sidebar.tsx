import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Info,
  Heart,
  User,
  ListTodo,
  X,
  Calendar,
  TrendingUp,
  MessageCircle,
  Search,
  LogIn,
  LogOut,
  Compass,
  BookOpen,
  Layers3,
  Flame,
  Bell,
  Globe,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useGlobalContext } from "../context/global";
import { useWatchlist } from "../context/WatchlistContext";
import { useProfileIdentity } from "../hooks/useProfileIdentity";
import { calculateWatchHours } from "../utils/watchRank";
import WatchRankBadge from "./ui/WatchRankBadge";
import { SeasonSwitcher } from "./ui/SeasonalAtmosphere";
import DayModeToggle from "./ui/DayModeToggle";

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar?: () => void;
  onClose?: () => void;
  onOpenAuth?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  toggleSidebar,
  onClose,
  onOpenAuth,
}) => {
  const { currentUser, logout } = useAuth();
  const { watchlist } = useWatchlist();
  const profileIdentity = useProfileIdentity();
  const watchHours = React.useMemo(() => calculateWatchHours(watchlist), [watchlist]);
  const { searchAnime, setSearch } = useGlobalContext();
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const handleClose = onClose || toggleSidebar || (() => {});
  const currentViewParam = new URLSearchParams(location.search).get("view");
  const navClass = (path: string, matchHistory?: boolean) => {
    let active = false;
    if (path === "/") {
      active = location.pathname === "/";
    } else if (path === "/community") {
      active =
        location.pathname === "/community" &&
        (matchHistory ? currentViewParam === "history" : currentViewParam !== "history");
    } else {
      active = location.pathname.startsWith(path);
    }
    return `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-montserrat font-semibold text-sm transition-all duration-150 ${
      active
        ? "bg-[#ffd700]/16 text-[#ffd700] [&>svg]:text-[#ffd700]"
        : "text-neutral-300 hover:text-white hover:bg-white/[0.07] [&>svg]:text-neutral-400 hover:[&>svg]:text-[#ffd700]"
    }`;
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearch(searchQuery);
      searchAnime(searchQuery);
      setSearchQuery("");
      handleClose();
      navigate("/");
    }
  };

  const handleLogoutClick = async () => {
    try {
      await logout();
      handleClose();
      navigate("/");
    } catch {
      // Graceful
    }
  };

  const handleLinkClick = (path: string) => {
    if (path === "/") {
      setSearch("");
    }
    handleClose();
  };

  return (
    <>
      {/* Dark Overlay */}
      <div
        onClick={handleClose}
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[1100] transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Sidebar Drawer */}
      <div
        aria-hidden={!isOpen}
        className={`helix-sidebar frosted-liquid fixed top-0 right-0 md:right-auto md:left-0 w-72 h-[100dvh] text-white z-[1110] flex flex-col transition-[transform,opacity] duration-300 ease-out overflow-hidden ${
          isOpen
            ? "translate-x-0 opacity-100 pointer-events-auto"
            : "translate-x-full md:-translate-x-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
          <div>
            <h3 className="font-montserrat text-lg font-bold text-[#ffd700]">Catalogue</h3>
          </div>
          <button onClick={handleClose} aria-label="Close Menu" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-[#ffd700] hover:bg-white/[0.15] hover:text-white transition-colors cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex min-h-0 flex-1 flex-col space-y-1 overflow-y-auto overscroll-contain px-4 py-4">
          <Link
            to="/"
            onClick={() => handleLinkClick("/")}
            className={navClass("/")}
          >
            <Home size={18} className="text-[#ffd700]" />
            <span>Home</span>
          </Link>

          <Link
            to="/popular"
            onClick={() => handleLinkClick("/popular")}
            className={navClass("/popular")}
          >
            <Flame size={18} className="text-[#ffd700]" />
            <span>Popular</span>
          </Link>

          <Link
            to="/airing"
            onClick={() => handleLinkClick("/airing")}
            className={navClass("/airing")}
          >
            <TrendingUp size={18} className="text-[#ffd700]" />
            <span>Airing</span>
          </Link>

          <Link
            to="/upcoming"
            onClick={() => handleLinkClick("/upcoming")}
            className={navClass("/upcoming")}
          >
            <Calendar size={18} className="text-[#ffd700]" />
            <span>Upcoming</span>
          </Link>

          <Link
            to="/genres"
            onClick={() => handleLinkClick("/genres")}
            className={navClass("/genres")}
          >
            <Compass size={18} className="text-[#ffd700]" />
            <span>Genres</span>
          </Link>

          <Link
            to="/manga"
            onClick={() => handleLinkClick("/manga")}
            className={navClass("/manga")}
          >
            <BookOpen size={18} className="text-[#ffd700]" />
            <span>Manga Universe</span>
          </Link>

          <Link
            to="/discovery"
            onClick={() => handleLinkClick("/discovery")}
            className={navClass("/discovery")}
          >
            <Search size={18} className="text-[#ffd700]" />
            <span>Anime Discover</span>
          </Link>

          <Link
            to="/digest"
            onClick={() => handleLinkClick("/digest")}
            className={navClass("/digest")}
          >
            <Bell size={18} className="text-[#ffd700]" />
            <span>Notifications & Digest</span>
          </Link>

          <Link
            to="/franchises"
            onClick={() => handleLinkClick("/franchises")}
            className={navClass("/franchises")}
          >
            <Layers3 size={18} className="text-[#ffd700]" />
            <span>Franchises</span>
          </Link>

          <Link
            to="/community"
            onClick={() => handleLinkClick("/community")}
            className={navClass("/community", false)}
          >
            <Globe size={18} />
            <span>Community</span>
          </Link>

          <Link
            to="/about"
            onClick={() => handleLinkClick("/about")}
            className={navClass("/about")}
          >
            <Info size={18} className="text-[#ffd700]" />
            <span>About Us</span>
          </Link>

          <div className="my-3 h-px w-full flex-shrink-0 bg-neutral-600/70" aria-hidden="true" />

          {currentUser && (
            <>
              <Link
                to="/favourites"
                onClick={() => handleLinkClick("/favourites")}
                className={navClass("/favourites")}
              >
                <Heart size={18} className="text-[#ffd700]" />
                <span>My Favorites</span>
              </Link>

              <Link
                to="/watchlist"
                onClick={() => handleLinkClick("/watchlist")}
                className={navClass("/watchlist")}
              >
                <ListTodo size={18} className="text-[#ffd700]" />
                <span>My Watchlist</span>
              </Link>

              <Link
                to="/community?view=history"
                onClick={() => handleLinkClick("/community?view=history")}
                className={navClass("/community", true)}
              >
                <MessageCircle size={18} />
                <span>My Activity</span>
              </Link>
            </>
          )}
        </nav>

        {/* User Account / Sign In Bottom Section */}
        <div className="flex-shrink-0 border-t border-white/[0.08] bg-white/[0.03] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {currentUser ? (
              <WatchRankBadge watchHours={watchHours} variant="compact" className="min-w-0 max-w-full" />
            ) : null}
            <div className="flex items-center gap-2 flex-nowrap">
              <DayModeToggle />
              <SeasonSwitcher />
            </div>
          </div>
          {currentUser ? (
            <div className="flex items-center gap-2">
              <Link to="/profile" onClick={() => handleLinkClick("/profile")} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition-colors ${location.pathname.startsWith("/profile") ? "bg-[#ffd700]/14" : "hover:bg-white/[0.07]"}`} aria-label="Open profile">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-white/[0.1] flex items-center justify-center text-[#ffd700] flex-shrink-0">
                  {profileIdentity.avatarUrl ? (
                    <img src={profileIdentity.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-montserrat text-sm font-bold">
                      {profileIdentity.displayName[0]?.toUpperCase() || "A"}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-montserrat font-bold text-sm text-white truncate">{profileIdentity.displayName}</p>
                  <span className="text-[11px] text-neutral-500">View profile</span>
                </div>
              </Link>
              <button
                onClick={handleLogoutClick}
                className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-red-500/15 text-red-300 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                handleClose();
                if (onOpenAuth) onOpenAuth();
              }}
              className="w-full py-2.5 bg-gradient-to-r from-[#ffd700] to-[#ffea00] text-black font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#ffd700]/20 hover:scale-[1.02] transition-all cursor-pointer"
            >
              <LogIn size={15} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
