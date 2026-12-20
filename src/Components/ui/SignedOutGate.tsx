import React from "react";
import { LogIn } from "lucide-react";
import AnimateIcon from "./AnimateIcon";
import SakugaButton from "./SakugaButton";

export interface SignedOutFeature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

interface SignedOutGateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  ctaLabel: string;
  features: SignedOutFeature[];
  onSignIn: () => void;
}

/**
 * Calm asymmetric signed-out panel explaining what each personal route
 * unlocks before opening the portaled AuthModal.
 */
export const SignedOutGate: React.FC<SignedOutGateProps> = ({
  icon,
  title,
  description,
  ctaLabel,
  features,
  onSignIn,
}) => (
  <main className="w-full max-w-4xl mx-auto px-4 pt-6 sm:pt-12 pb-16 flex-1 flex items-center justify-center">
    <section className="frosted-liquid w-full rounded-3xl p-6 sm:p-9 shadow-2xl">
      <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-6 md:gap-9 items-center text-left">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2.5 text-[#ffd700]">
            <AnimateIcon animation="sparkle" animateOnMount>
              {icon}
            </AnimateIcon>
            <span className="h-px w-8 bg-[#ffd700]/45" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-montserrat text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md">
              {description}
            </p>
          </div>

          <div className="pt-1">
            <SakugaButton
              effect="slash"
              onClick={onSignIn}
              className="px-6 py-2.5 text-sm shadow-sm"
            >
              <AnimateIcon animation="nudge-right">
                <LogIn size={16} />
              </AnimateIcon>
              <span>{ctaLabel}</span>
            </SakugaButton>
          </div>
        </div>

        <ul className="divide-y divide-white/[0.07] border-t md:border-t-0 md:border-l border-white/[0.07] pt-4 md:pt-0 md:pl-7">
          {features.map((feat) => (
            <li key={feat.title} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
              <span className="mt-0.5 text-[#ffd700] flex-shrink-0" aria-hidden="true">
                {feat.icon}
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-montserrat font-semibold text-white">
                  {feat.title}
                </p>
                <p className="text-[11px] text-neutral-400 leading-snug">
                  {feat.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  </main>
);

export default SignedOutGate;
