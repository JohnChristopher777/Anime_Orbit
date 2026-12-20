import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import AuthModal from "./AuthModal";
import { useAuth } from "../context/AuthContext";
import { useGlobalContext } from "../context/global";
import { searchAnime as getSuggestions } from "../services/anilist";
import { db } from "../firebase/config";
import { doc, getDoc } from "firebase/firestore";
import ProgressiveImage from "./ProgressiveImage";
import { useNotifications } from "../hooks/useNotifications";
import { useWatchlist } from "../context/WatchlistContext";
import { calculateWatchHours } from "../utils/watchRank";
import {
  AURA_CHANGE_EVENT,
  getAuraById,
  PROFILE_AURAS,
  readSavedAura,
  saveLocalAura,
  type ProfileAuraId,
} from "../utils/profileAura";
import { SeasonSwitcher } from "./ui/SeasonalAtmosphere";
import JapaneseSprite from "./ui/JapaneseSprite";
import SakugaSlider from "./ui/SakugaSlider";
import AnimateIcon from "./ui/AnimateIcon";
import { triggerSakugaCelebration } from "./ui/SakugaCelebration";
import { readSeasonSettings, saveSeasonSettings, type SeasonSettings } from "../utils/seasonTheme";
import {
  readPerformanceSetting,
  savePerformanceSetting,
  type PerformanceSetting,
} from "../utils/performanceMode";
import {
  User,
  LogOut,
  Heart,
  Menu,
  Search,
  ListTodo,
  Star,
  ChevronDown,
  MessageCircle,
  X,
  Bell,
  Globe,
  Flame,
} from "lucide-react";

export const Nav: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [seasonCfg, setSeasonCfg] = useState<SeasonSettings>(() => readSeasonSettings());
  const [perfSetting, setPerfSetting] = useState<PerformanceSetting>(() => readPerformanceSetting());
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userPhoto, setUserPhoto] = useState<string>("");

  const { currentUser, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { watchlist } = useWatchlist();
  const { searchAnime, setSearch } = useGlobalContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [equippedAura, setEquippedAura] = useState<ProfileAuraId>(() => readSavedAura());
  const watchHours = React.useMemo(() => calculateWatchHours(watchlist), [watchlist]);

  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const suggestionRequest = useRef(0);

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      setUserPhoto("");
      return;
    }
    setUserPhoto(currentUser.photoURL || "");
    setAvatarImgError(false);

    getDoc(doc(db, "users", currentUser.uid))
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.avatarUrl) {
            setUserPhoto(data.avatarUrl);
            setAvatarImgError(false);
          }
          if (data.equippedAura) {
            setEquippedAura(data.equippedAura as ProfileAuraId);
            saveLocalAura(data.equippedAura as ProfileAuraId);
          }
        }
      })
      .catch(() => {});

    const handleAuraChange = (e: Event) => {
      const next = (e as CustomEvent<ProfileAuraId>).detail;
      if (next) setEquippedAura(next);
    };
    const handleProfileUpdated = (e: any) => {
      if (e.detail && "avatarUrl" in e.detail) {
        setUserPhoto(e.detail.avatarUrl || "");
        setAvatarImgError(false);
      }
    };

    window.addEventListener("orbit_profile_updated", handleProfileUpdated);
    window.addEventListener(AURA_CHANGE_EVENT, handleAuraChange);
    return () => {
      window.removeEventListener("orbit_profile_updated", handleProfileUpdated);
      window.removeEventListener(AURA_CHANGE_EVENT, handleAuraChange);
    };
  }, [currentUser]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const closeWithEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileSearchOpen(false); };
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [mobileSearchOpen]);

  useEffect(() => {
    const query = searchQuery.trim();
    const requestId = ++suggestionRequest.current;
    if (query.length < 1) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      setShowSuggestions(true);
      try {
        const results = await getSuggestions(query, 6);
        if (requestId === suggestionRequest.current) setSuggestions(results);
      } catch {
        if (requestId === suggestionRequest.current) setSuggestions([]);
      } finally {
        if (requestId === suggestionRequest.current) setSuggestionsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideDesktopSearch = searchRef.current?.contains(target);
      const insideMobileSearch = mobileSearchRef.current?.contains(target);
      if (!insideDesktopSearch && !insideMobileSearch) {
        setShowSuggestions(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearch(searchQuery);
      searchAnime(searchQuery);
      setShowSuggestions(false);
      setMobileSearchOpen(false);
      navigate("/");
    }
  };

  const closeSearchAfterNavigation = () => {
    setShowSuggestions(false);
    setMobileSearchOpen(false);
    setSearchQuery("");
  };

  const handleSuggestionClick = (animeId: number) => {
    navigate(`/anime/${animeId}`);
    closeSearchAfterNavigation();
  };

  const handleLogout = async () => {
    if (!window.confirm("Sign out of Anime Helix?")) return;
    try {
      await logout();
      setUserMenuOpen(false);
      navigate("/");
    } catch {
      // Graceful
    }
  };

  const isScrolled = scrolled || location.pathname !== "/" || mobileSearchOpen;
  const profileLabel = (currentUser?.displayName || currentUser?.email?.split("@")[0] || "User")
    .trim();

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50 px-2 sm:px-4 pt-2 sm:pt-2.5 transition-all duration-300 pointer-events-none"
      >
        <div
          className={`pointer-events-auto relative w-full h-[50px] sm:h-[54px] px-2.5 sm:px-4 flex items-center justify-between gap-2 max-w-[1160px] mx-auto transition-all duration-300 ${
            isScrolled ? "liquid-glass-pill" : "liquid-glass-pill--top"
          }`}
        >
          {/* Left Section: Menu Toggle & Compact Glowing Logo */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Navigation Menu"
              aria-expanded={sidebarOpen}
              data-sakuga="pulse"
              className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-[#ffd700] hover:bg-white/[0.16] active:scale-95 transition-all duration-200 cursor-pointer flex-shrink-0"
            >
              <Menu size={16} />
            </button>

            <Link
              to="/"
              onClick={() => setSearch("")}
              data-sakuga="slash"
              className="flex items-center gap-0.5 font-montserrat font-extrabold text-base sm:text-lg tracking-tight whitespace-nowrap flex-shrink-0"
            >
              <span className="text-[#ffd700] drop-shadow-[0_0_12px_rgba(255,215,0,0.45)]">
                ANiME
              </span>
              <span className="text-white">
                Helix
              </span>
            </Link>
          </div>

          {/* Center Navigation Links — mathematically sized so the pill NEVER overflows after login */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0 flex-shrink">
            {[
              { to: "/popular", label: "Popular" },
              { to: "/airing", label: "Airing" },
              { to: "/manga", label: "Manga" },
              { to: "/discovery", label: "Discover" },
              { to: "/watchlist", label: "Watchlist" },
              { to: "/community", label: "Community" },
            ].map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  data-sakuga="pulse"
                  className={`px-2.5 xl:px-3 py-1 rounded-full font-montserrat font-semibold text-xs xl:text-[13px] whitespace-nowrap transition-all duration-200 ${
                    active
                      ? "bg-[#ffd700]/16 text-[#ffd700]"
                      : "text-white/80 hover:text-[#ffd700] hover:bg-white/[0.07]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right Section: Compact Search, Bell & Overflow-Safe User Chip */}
          <div className="mr-10 flex flex-shrink-0 items-center gap-1.5 sm:gap-2 md:mr-0">
            {/* Desktop / Tablet Search Input (md and up) */}
            <div ref={searchRef} className="hidden md:block relative">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center"
              >
                <Search
                  size={14}
                  className="absolute left-3 z-10 text-neutral-300 pointer-events-none"
                />
                <input
                  id="navbar-search-input"
                  name="navbarSearch"
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowSuggestions(true);
                  }}
                  className="w-32 lg:w-36 xl:w-44 bg-white/[0.08] focus:w-44 xl:focus:w-56 text-white text-xs pl-8 pr-7 py-1.5 rounded-full outline-none transition-all duration-200 placeholder-neutral-400 focus:bg-white/[0.14]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setShowSuggestions(false);
                    }}
                    className="absolute right-3 text-neutral-400 hover:text-[#ffd700] transition-colors p-0.5 cursor-pointer"
                    title="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </form>

              {/* Desktop Suggestions Dropdown */}
              {showSuggestions && (suggestionsLoading || suggestions.length > 0) && (
                <div className="nav-search-results frosted-liquid absolute top-full left-0 right-0 mt-2 rounded-2xl overflow-hidden max-h-80 overflow-y-auto z-50 divide-y divide-white/[0.07]">
                  {suggestionsLoading && <div className="nav-search-results__loading"><span /><span /><span /></div>}
                  {!suggestionsLoading && Array.from(
                    new Map(suggestions.map((item) => [item.mal_id, item])).values()
                  ).map((anime, idx) => {
                    const title = anime.title_english || anime.title;
                    const img =
                      anime.images?.jpg?.image_url ||
                      anime.images?.jpg?.large_image_url;

                    return (
                      <div
                        key={`sugg-${anime.mal_id}-${idx}`}
                        onClick={() => handleSuggestionClick(anime.mal_id)}
                        className="flex items-center gap-3 p-2.5 hover:bg-white/[0.1] cursor-pointer transition-colors"
                      >
                        <ProgressiveImage
                          src={img}
                          alt={title}
                          wrapperClassName="w-9 h-12 rounded-lg flex-shrink-0"
                          className="w-9 h-12 object-cover rounded-lg flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-white text-xs sm:text-sm font-semibold truncate">
                            {title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-neutral-400 mt-0.5">
                            {anime.score && (
                              <span className="flex items-center gap-0.5 text-[#ffd700] font-bold">
                                <Star size={11} fill="#ffd700" />
                                {anime.score}
                              </span>
                            )}
                            <span>•</span>
                            <span>{anime.type || "TV"}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Search Toggle Button (Screen < md) */}
            <button
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              aria-label="Toggle Search Bar"
              className={`md:hidden p-2 rounded-full transition-all cursor-pointer ${
                mobileSearchOpen
                  ? "bg-[#ffd700] text-black"
                  : "bg-white/[0.08] text-neutral-300 hover:text-[#ffd700]"
              }`}
            >
              <Search size={16} />
            </button>

            <Link
              to="/digest"
              aria-label={unreadCount ? `Open notifications, ${unreadCount} unread` : "Open notifications and anime digest"}
              title={unreadCount ? `${unreadCount} unread notifications` : "Notifications and anime digest"}
              className={`nav-digest-bell nav-digest-bell--header ${location.pathname === "/digest" ? "is-active" : ""}`}
            >
              <AnimateIcon animation="bell" animateOnMount>
                <Bell size={17} />
              </AnimateIcon>
              {unreadCount > 0 && <span aria-hidden="true">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </Link>

            {/* User Profile or Sign In Button */}
            {currentUser ? (
              <div ref={userMenuRef} className="relative flex-shrink-0">
                {(() => {
                  const activeAura = getAuraById(equippedAura);
                  const showAura = equippedAura !== "sumi";
                  return (
                    <div
                      className={
                        showAura
                          ? "nav-profile-aura-wrap"
                          : "relative inline-flex flex-shrink-0"
                      }
                      style={
                        {
                          "--aura-primary": activeAura.primary,
                          "--aura-secondary": activeAura.secondary,
                        } as React.CSSProperties
                      }
                    >
                      {showAura && (
                        <span className="nav-profile-aura-spin" aria-hidden="true" />
                      )}
                      <button
                        onClick={() => setUserMenuOpen(!userMenuOpen)}
                        className="nav-profile-trigger flex items-center gap-2 bg-[#101018]/20 backdrop-blur-md text-white hover:bg-[#191926]/40 px-2 sm:px-3 py-1 rounded-full font-montserrat font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer flex-shrink-0"
                        style={{ background: "rgba(14, 14, 22, 0.9)" }}
                      >
                        <div className="w-6 h-6 rounded-full bg-white/[0.1] flex items-center justify-center text-[#ffd700] overflow-hidden flex-shrink-0">
                          {userPhoto && !avatarImgError ? (
                            <img
                              src={userPhoto}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                              onError={() => setAvatarImgError(true)}
                            />
                          ) : (
                            <span className="font-montserrat font-bold text-[11px] text-[#ffd700]">
                              {(currentUser.displayName || currentUser.email || "U")[0].toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="nav-profile-label hidden sm:inline max-w-[144px] lg:max-w-[172px] truncate text-white font-bold tracking-tight text-xs">
                          {profileLabel}
                        </span>
                        <ChevronDown
                          size={12}
                          className={`transition-transform duration-200 text-[#ffd700] ${
                            userMenuOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>
                  );
                })()}

                {userMenuOpen && (
                  <div className="nav-profile-dropdown helix-game-menu absolute top-full right-0 mt-2.5 w-[300px] rounded-xl p-2 z-50 flex flex-col gap-1.5">
                    {/* Navigation Links (Top) */}
                    <div className="flex flex-col gap-0.5">
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <User size={15} className="helix-icon-nudge" />
                        <span>Profile</span>
                      </Link>
                      <Link
                        to="/digest"
                        onClick={() => setUserMenuOpen(false)}
                        className="nav-profile-digest md:hidden helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <span className="relative"><Bell size={15} className="helix-icon-nudge" />{unreadCount > 0 && <i aria-hidden="true" />}</span>
                        <span>{unreadCount > 0 ? `Notifications (${unreadCount})` : "Notifications"}</span>
                      </Link>
                      <Link
                        to="/favourites"
                        onClick={() => setUserMenuOpen(false)}
                        className="helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <Heart size={15} className="helix-icon-nudge" />
                        <span>My Favorites</span>
                      </Link>
                      <Link
                        to="/watchlist"
                        onClick={() => setUserMenuOpen(false)}
                        className="helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <ListTodo size={15} className="helix-icon-nudge" />
                        <span>My Watchlist</span>
                      </Link>
                      <Link
                        to="/community"
                        onClick={() => setUserMenuOpen(false)}
                        className="helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <Globe size={15} className="helix-icon-nudge" />
                        <span>Community</span>
                      </Link>
                      <Link
                        to="/community?view=history"
                        onClick={() => setUserMenuOpen(false)}
                        className="helix-game-menu__link flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors"
                      >
                        <MessageCircle size={15} className="helix-icon-nudge" />
                        <span>My Activity</span>
                      </Link>
                    </div>

                    {/* Season & Inbuilt SakugaSlider Controls (compact 2-col with generous thumb margin) */}
                    <div className="helix-game-menu__section px-3.5 py-2.5 rounded-lg space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-montserrat font-bold opacity-75">Graphics</span>
                        <button
                          type="button"
                          onClick={() => {
                            const order: PerformanceSetting[] = ["auto", "low", "full"];
                            const next = order[(order.indexOf(perfSetting) + 1) % order.length];
                            setPerfSetting(next);
                            savePerformanceSetting(next);
                          }}
                          className="rounded-full bg-white/[0.08] hover:bg-white/[0.15] px-2.5 py-0.5 text-[11px] font-montserrat font-bold text-[#ffd700] cursor-pointer transition-colors"
                          title="Switch VFX & blur strength (Auto uses Low GPU on mobile hardware)"
                        >
                          {perfSetting === "auto" ? "Auto" : perfSetting === "low" ? "Low VFX" : "Max VFX"}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-montserrat font-bold opacity-75">Season</span>
                        <SeasonSwitcher className="!py-0.5 !px-2 !text-[11px] flex-shrink-0" />
                      </div>
                      <div className="grid grid-cols-2 gap-4 px-1.5 text-[10px] text-neutral-300">
                        <div className="min-w-0 space-y-1">
                          <div className="flex justify-between tabular-nums"><span>Speed</span><span>{seasonCfg.speed.toFixed(1)}×</span></div>
                          <div className="px-1.5">
                            <SakugaSlider
                              value={seasonCfg.speed}
                              min={0.4}
                              max={2}
                              step={0.1}
                              celebrateComplete={false}
                              ariaLabel="Season particle speed"
                              onChange={(val) => setSeasonCfg(saveSeasonSettings({ speed: val }))}
                            />
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex justify-between tabular-nums"><span>Amount</span><span>{Math.round(seasonCfg.amount * 100)}%</span></div>
                          <div className="px-1.5">
                            <SakugaSlider
                              value={seasonCfg.amount}
                              min={0.25}
                              max={1.8}
                              step={0.15}
                              celebrateComplete={false}
                              ariaLabel="Season particle amount"
                              onChange={(val) => setSeasonCfg(saveSeasonSettings({ amount: val }))}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Colorful 8-Tier Aura Grid (4x2) */}
                    <div className="helix-game-menu__section px-2.5 py-2 rounded-lg space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-montserrat font-bold opacity-75">
                        <span>Aura</span>
                        <span className="tabular-nums">
                          {PROFILE_AURAS.filter((a) => watchHours >= a.minHours).length}/{PROFILE_AURAS.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {PROFILE_AURAS.map((aura) => {
                          const unlocked = watchHours >= aura.minHours;
                          const active = equippedAura === aura.id;
                          return (
                            <button
                              key={aura.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                setEquippedAura(aura.id);
                                saveLocalAura(aura.id);
                                triggerSakugaCelebration(`${aura.name} equipped`, {
                                  sprite: aura.sprite,
                                  accent: aura.primary,
                                  duration: 1400,
                                });
                              }}
                              title={unlocked ? `${aura.name}` : `${aura.name} (${aura.minHours}h)`}
                              aria-label={`Equip ${aura.name} aura`}
                              data-active={active ? "true" : "false"}
                              className={`helix-game-menu__aura grid h-9 place-items-center rounded-md transition-transform cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                active ? "is-active scale-105" : "hover:scale-105"
                              }`}
                              style={
                                {
                                  "--aura-primary": aura.primary,
                                  "--aura-glow": aura.glow,
                                } as React.CSSProperties
                              }
                            >
                              <JapaneseSprite name={aura.sprite} size={20} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="my-0.5 h-px bg-[var(--scroll-rule,rgba(255,255,255,0.1))]" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="helix-game-menu__link helix-game-menu__link--danger flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors w-full text-left cursor-pointer"
                    >
                      <LogOut size={15} className="helix-icon-nudge" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                aria-label="Sign in"
                className="flex items-center gap-1.5 bg-gradient-to-r from-[#ffd700] to-[#ffea00] text-neutral-900 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-montserrat font-bold text-xs sm:text-sm hover:scale-105 hover:shadow-[0_0_20px_rgba(255,215,0,0.5)] active:scale-95 transition-all duration-200 flex-shrink-0 cursor-pointer whitespace-nowrap"
              >
                <User size={14} className="sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

          </div>
          {/* Mobile sidebar trigger inside the floating pill */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open Navigation Menu"
            aria-expanded={sidebarOpen}
            className="mobile-sidebar-trigger absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/[0.08] text-[#ffd700] transition-all duration-200 hover:bg-white/[0.16] active:scale-95 md:hidden"
          >
            <Menu size={18} />
          </button>
        </div>

        {/* Compact mobile search below the navbar */}
        {mobileSearchOpen && (
          <div ref={mobileSearchRef} className="pointer-events-auto md:hidden absolute top-[calc(100%+6px)] left-2 right-2 z-[60] frosted-liquid rounded-2xl px-3 py-2.5 animate-in fade-in slide-in-from-top-1 duration-150" role="search" aria-label="Search anime">
            <div className="w-full max-w-xl mx-auto">
            <div className="flex items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="relative flex flex-1 items-center">
              <Search
                size={16}
                className="absolute left-3.5 z-10 text-[#ffd700] pointer-events-none"
              />
              <input
                id="mobile-search-input"
                name="mobileSearch"
                type="text"
                autoFocus
                placeholder="Search anime..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                className="w-full bg-white/[0.09] text-white text-sm pl-10 pr-9 py-2.5 rounded-full outline-none transition-all placeholder-neutral-400 focus:bg-white/[0.14]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setShowSuggestions(false);
                  }}
                  className="absolute right-3.5 text-neutral-400 hover:text-[#ffd700] transition-colors p-1 cursor-pointer"
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </form>
            <button type="button" onClick={() => { setMobileSearchOpen(false); setShowSuggestions(false); }} className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-white/[0.09] text-neutral-300 hover:bg-white/[0.16] hover:text-[#ffd700]" aria-label="Close search"><X size={17} /></button>
            </div>

            {/* Mobile Suggestions Dropdown */}
            {showSuggestions && (suggestionsLoading || suggestions.length > 0) && (
              <div className="nav-search-results frosted-liquid mt-2.5 rounded-2xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-white/[0.07]">
                {suggestionsLoading && <div className="nav-search-results__loading"><span /><span /><span /></div>}
                {!suggestionsLoading && Array.from(
                  new Map(suggestions.map((item) => [item.mal_id, item])).values()
                ).map((anime, idx) => {
                  const title = anime.title_english || anime.title;
                  const img =
                    anime.images?.jpg?.image_url ||
                    anime.images?.jpg?.large_image_url;

                  return (
                    <Link
                      to={`/anime/${anime.mal_id}`}
                      key={`mob-sugg-${anime.mal_id}-${idx}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.preventDefault();
                        handleSuggestionClick(Number(anime.mal_id));
                      }}
                      className="flex w-full touch-manipulation items-center gap-3 p-3 text-left hover:bg-white/[0.1] active:bg-white/[0.14] cursor-pointer transition-colors"
                    >
                      <ProgressiveImage
                        src={img}
                        alt={title}
                        wrapperClassName="w-9 h-12 rounded-lg flex-shrink-0"
                        className="w-9 h-12 object-cover rounded-lg flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-white text-xs sm:text-sm font-semibold truncate">
                          {title}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-neutral-400 mt-0.5">
                          {anime.score && (
                            <span className="flex items-center gap-0.5 text-[#ffd700] font-bold">
                              <Star size={10} fill="#ffd700" />
                              {anime.score}
                            </span>
                          )}
                          <span>•</span>
                          <span>{anime.type || "TV"}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {!suggestionsLoading && searchQuery.trim().length >= 1 && showSuggestions && suggestions.length === 0 && <div className="mt-2 rounded-xl border border-white/10 bg-[#15151b] p-4 text-center text-xs text-neutral-400">No matching anime found.</div>}
            </div>
          </div>
        )}
      </nav>

      <Sidebar
        isOpen={sidebarOpen}
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onClose={() => setSidebarOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
};

export default Nav;
