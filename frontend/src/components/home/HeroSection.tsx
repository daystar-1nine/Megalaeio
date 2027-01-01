"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { EVENT_INFO } from "@/lib/config";
import { ButtonLink } from "@/components/ui/Button";
import { CountdownDisplay } from "@/components/home/CountdownDisplay";
import { HeroFallbackArt } from "@/components/home/HeroFallbackArt";
import { MOTION_EASE } from "@/components/motion/tokens";

const HeroScene3D = dynamic(
  () => import("@/components/home/HeroScene3D").then((m) => m.HeroScene3D),
  {
    ssr: false,
    loading: () => <HeroFallbackArt />,
  }
);

export function HeroSection() {
  const reduced = useReducedMotion();

  const itemAnim = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.42, delay, ease: MOTION_EASE },
        };

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative blueprint-grid border-b-2 border-charcoal overflow-hidden"
    >
      {/* Top crisp tri-color structural register strip */}
      <div className="h-1 w-full flex" aria-hidden="true">
        <div className="w-24 bg-brick-red" />
        <div className="w-16 bg-sunny-yellow" />
        <div className="w-20 bg-electric-blue" />
      </div>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Editorial typography column */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div {...itemAnim(0)} className="inline-flex items-center gap-2 border border-charcoal bg-surface px-3 py-1 rounded-[3px]">
              <span className="h-2 w-2 bg-brick-red rounded-full shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-wide text-charcoal">
                {EVENT_INFO.description}
              </span>
            </motion.div>

            <motion.div {...itemAnim(0.06)}>
              <h1
                id="hero-heading"
                className="font-display text-5xl sm:text-6xl xl:text-[72px] font-bold tracking-tight text-charcoal leading-[0.98]"
              >
                MEGALEIO{" "}
                <span className="text-electric-blue inline-block">2027</span>
              </h1>
              <p className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-brick-red tracking-tight">
                {EVENT_INFO.tagline}
              </p>
            </motion.div>

            <motion.div {...itemAnim(0.12)} className="space-y-2 text-base text-ink-muted max-w-xl">
              <p className="flex items-start gap-2.5 text-charcoal font-semibold">
                <MapPin className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" aria-hidden="true" />
                <span>{EVENT_INFO.institution}</span>
              </p>
              <p className="flex items-center gap-2.5 text-sm font-medium text-ink-muted">
                <CalendarDays className="h-4 w-4 text-brick-red shrink-0" aria-hidden="true" />
                <span>{EVENT_INFO.datesLabel} · Prize Pool: {EVENT_INFO.prizePoolNotice}</span>
              </p>
            </motion.div>

            <motion.div {...itemAnim(0.18)} className="flex flex-wrap items-center gap-3.5 pt-1">
              <ButtonLink href="/register" variant="primary" size="lg">
                Register Now <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/events" variant="secondary" size="lg">
                Explore Events
              </ButtonLink>
            </motion.div>

            <motion.div {...itemAnim(0.24)} className="pt-2">
              <CountdownDisplay />
            </motion.div>
          </div>

          {/* 3D Modular Engineering Sculpture Column */}
          <div className="lg:col-span-6">
            <div className="relative h-[310px] sm:h-[390px] lg:h-[470px] w-full">
              <HeroScene3D />
            </div>
            <p className="mt-2 text-right font-mono text-[11px] tracking-wider text-ink-subtle">
              ORIGINAL 3D MODULAR CONCEPT · {EVENT_INFO.associatedEvent}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
