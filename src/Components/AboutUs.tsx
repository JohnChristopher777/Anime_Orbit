import React from "react";
import { Link } from "react-router-dom";
import SEO from "./SEO";
import Footer from "./Footer";
import { Shield, Zap, Layers, ArrowRight } from "lucide-react";

const ASCII_HELIX = `    AT━━━━CG
   C━━━━━━━G
    G━━━━TA
      TA
    T━━━━AG
   A━━━━━━━T
    C━━━━GC`;

export const AboutUs: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-14 space-y-10 flex-1">
        <SEO
          title="About Anime Helix — Anime Coded in Our DNA"
          description="Anime Helix, formerly Anime Orbit, connects every strand of your anime and manga journey with watchlists, episode and chapter notes, guides, reviews, ratings, and tier lists."
          keywords="about Anime Helix, Anime Orbit, AnimeOrbit, anime tracker, manga tracker, anime guide"
          url="https://animehelix.web.app/about"
        />

        {/* Hero */}
        <section className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-8 items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#ffd700]/12 px-3.5 py-1 text-xs font-montserrat font-bold text-[#ffd700]">
              Anime Helix
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold font-montserrat tracking-tight text-white leading-tight">
              Anime coded in our DNA.
            </h1>
            <p className="text-neutral-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Every episode logged, chapter discussed, franchise mapped, and favorite ranked weaves into one living strand. Formerly Anime Orbit, rebuilt with faster discovery, deeper timelines, and cleaner personal tracking.
            </p>
            <div className="pt-1">
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-[#ffd700] hover:bg-[#ffea00] text-black font-bold px-6 py-3 rounded-full text-sm font-montserrat transition-transform hover:scale-[1.03]"
              >
                <span>Start Exploring</span>
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>

          <pre
            aria-hidden="true"
            className="hidden md:block rounded-2xl bg-white/[0.04] border border-white/10 p-6 font-mono text-sm leading-relaxed text-[#ffd700]/85 text-center select-none overflow-hidden"
          >
            {ASCII_HELIX}
          </pre>
        </section>

        {/* Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-white/[0.04] p-6 space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#ffd700]/14 text-[#ffd700] grid place-items-center">
              <Zap size={20} />
            </div>
            <h2 className="font-montserrat font-bold text-base text-white">Rich Catalogue Insights</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Studios, airing schedules, character links, voice casts, and full episode and chapter guides in one place.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-6 space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#ffd700]/14 text-[#ffd700] grid place-items-center">
              <Layers size={20} />
            </div>
            <h2 className="font-montserrat font-bold text-base text-white">Chronological Timelines</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Navigate complex franchises by original source, prequels, sequels, side stories, and movies without guesswork.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-6 space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#ffd700]/14 text-[#ffd700] grid place-items-center">
              <Shield size={20} />
            </div>
            <h2 className="font-montserrat font-bold text-base text-white">Cloud-Synced Lists</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Keep your watchlist, favorites tier boards, progress notes, and reviews safely synced across every device.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AboutUs;
