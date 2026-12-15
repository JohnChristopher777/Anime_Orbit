import React from "react";
import { Link } from "react-router-dom";
import SEO from "./SEO";
import Footer from "./Footer";
import {
  Compass,
  Sparkles,
  Shield,
  Zap,
  Layers,
  Flame,
  ArrowRight,
} from "lucide-react";

export const AboutUs: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col"><main className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-12 space-y-10 sm:space-y-12 flex-1">
      <SEO
        title="About Anime Helix (formerly Anime Orbit)"
        description="Anime Helix, formerly known as Anime Orbit, connects every strand of your anime and manga journey with watchlists, episode and chapter notes, guides, reviews, ratings, and tier lists."
        keywords="about Anime Helix, Anime Orbit, AnimeOrbit, anime tracker, manga tracker, anime guide, episode notes, tier lists"
        url="https://animehelix.web.app/about"
      />
      {/* Hero Section */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-[#ffd700]/15 border border-[#ffd700]/40 text-[#ffd700] px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-montserrat">
          <Sparkles size={14} />
          <span>About Anime Helix</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold font-staatliches uppercase tracking-wider text-white">
          The Ultimate Interactive Anime Database
        </h1>
        <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
          Anime Helix connects every strand of your anime and manga journey: real-time ratings, chronological franchise paths, episode and chapter logs, reviews, tier lists, and a personal watchlist that syncs across devices.
        </p>
        <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
          Anime Helix is the new name of Anime Orbit. The service, saved journeys, and catalogue continue here under one clearer identity.
        </p>
      </div>

      {/* Feature Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="p-6 bg-neutral-900/60 border border-white/10 hover:border-[#ffd700]/40 rounded-2xl space-y-3 transition-all">
          <div className="w-12 h-12 rounded-xl bg-[#ffd700]/10 border border-[#ffd700]/30 text-[#ffd700] flex items-center justify-center">
            <Zap size={24} />
          </div>
          <h3 className="font-montserrat font-bold text-lg text-white">
            Rich Catalogue Insights
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Ultra-fast, rich metadata including true animation studios, production companies, airing countdowns, and character voice actors.
          </p>
        </div>

        <div className="p-6 bg-neutral-900/60 border border-white/10 hover:border-[#ffd700]/40 rounded-2xl space-y-3 transition-all">
          <div className="w-12 h-12 rounded-xl bg-[#ffd700]/10 border border-[#ffd700]/30 text-[#ffd700] flex items-center justify-center">
            <Layers size={24} />
          </div>
          <h3 className="font-montserrat font-bold text-lg text-white">
            Chronological Relations
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Explore anime timelines sorted strictly by Original Manga/Novel, Prequels/Sequels, Side Stories, and Movies in vertical portrait posters.
          </p>
        </div>

        <div className="p-6 bg-neutral-900/60 border border-white/10 hover:border-[#ffd700]/40 rounded-2xl space-y-3 transition-all">
          <div className="w-12 h-12 rounded-xl bg-[#ffd700]/10 border border-[#ffd700]/30 text-[#ffd700] flex items-center justify-center">
            <Shield size={24} />
          </div>
          <h3 className="font-montserrat font-bold text-lg text-white">
            Cloud Watchlist & Reviews
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Secure cloud persistence for your watching status, favorite anime, reviews, and community comments across devices.
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="text-center pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[#ffd700] hover:bg-[#ffea00] text-black font-bold px-8 py-3.5 rounded-full text-sm font-montserrat shadow-xl hover:scale-105 transition-all cursor-pointer"
        >
          <span>Start Exploring Anime</span>
          <ArrowRight size={18} />
        </Link>
      </div>
    </main><Footer /></div>
  );
};

export default AboutUs;
