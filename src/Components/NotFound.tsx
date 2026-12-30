import React from "react";
import { ArrowLeft, BookOpen, Home, Tv } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AnimateIcon from "./ui/AnimateIcon";
import ProgressiveImage from "./ProgressiveImage";
import SEO from "./SEO";
import Footer from "./Footer";

export const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Page Not Found"
        description="This page could not be found on Anime Helix."
        noIndex
      />
      <main className="min-h-[75vh] flex flex-1 items-center justify-center px-4 sm:px-6 py-14 sm:py-20">
        <section className="frosted-liquid w-full max-w-2xl rounded-3xl p-6 sm:p-10 shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6 sm:gap-8 items-center text-center sm:text-left">
            <div className="flex justify-center">
              <ProgressiveImage
                src="/lost.jpg"
                alt="Zoro is lost"
                loading="eager"
                wrapperClassName="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl bg-white/[0.96] shadow-xl overflow-hidden"
                className="w-full h-full object-contain p-3"
              />
            </div>

            <div className="space-y-3 min-w-0">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffd700]">
                <span>404</span>
                <span className="h-1 w-1 rounded-full bg-[#ffd700]/60" aria-hidden="true" />
                <span className="text-neutral-300">Strand not found</span>
              </span>
              <h1 className="font-montserrat text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                Even Zoro couldn’t find this page.
              </h1>
              <p className="text-sm leading-relaxed text-neutral-300">
                The anime or manga address may have changed, or this route never existed.
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#ffd700] px-5 py-2.5 text-sm font-semibold text-[#0b0c10] hover:bg-[#ffe44d] transition-colors"
                >
                  <AnimateIcon animation="pop">
                    <Home size={16} />
                  </AnimateIcon>
                  <span>Go home</span>
                </Link>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.14] transition-colors cursor-pointer"
                >
                  <AnimateIcon animation="nudge-left">
                    <ArrowLeft size={16} />
                  </AnimateIcon>
                  <span>Back</span>
                </button>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-semibold text-neutral-300">
                <Link
                  to="/popular"
                  className="inline-flex items-center gap-1.5 hover:text-[#ffd700] transition-colors"
                >
                  <Tv size={14} />
                  <span>Browse anime</span>
                </Link>
                <Link
                  to="/manga"
                  className="inline-flex items-center gap-1.5 hover:text-[#d7b5ff] transition-colors"
                >
                  <BookOpen size={14} />
                  <span>Browse manga</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
