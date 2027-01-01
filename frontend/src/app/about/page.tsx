import type { Metadata } from "next";
import { Building2, CalendarDays, Cpu, Layers } from "lucide-react";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { ButtonLink } from "@/components/ui/Button";
import { EVENT_INFO } from "@/lib/config";

export const metadata: Metadata = {
  title: "About",
  description: `About ${EVENT_INFO.name} and ${EVENT_INFO.institution}.`,
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          Event &amp; Host Institution
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          About {EVENT_INFO.name}
        </h1>
        <p className="mt-3 text-lg font-display font-medium text-electric-blue">
          {EVENT_INFO.tagline}
        </p>
      </div>
      <BlueprintReveal />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold text-charcoal">
            Event Overview
          </h2>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            <strong>{EVENT_INFO.name}</strong> is a{" "}
            <strong>{EVENT_INFO.description}</strong> associated with{" "}
            <strong>{EVENT_INFO.institution}</strong>. The festival brings together students across
            disciplines through engineering, robotics, structural design, strategic thinking, quiz,
            esports, and strength competitions built around a modular engineering visual theme.
          </p>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            The event poster also features <strong>{EVENT_INFO.associatedEvent}</strong> across
            two tracks: <strong>{EVENT_INFO.tracks.join(" and ")}</strong>. Detailed rules,
            eligibility requirements, fees, prize amounts, timings, and venue directions will be
            published strictly as organizers confirm them.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <ButtonLink href="/events" variant="primary">
              Explore Competitions
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary">
              Contact Coordinators
            </ButtonLink>
          </div>
        </section>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-charcoal text-off-white border-2 border-charcoal rounded-[4px] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Building2 className="h-5 w-5 text-sunny-yellow shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs uppercase tracking-wider text-off-white/60 font-semibold">
                  Host Institution
                </p>
                <p className="font-display text-lg font-semibold text-white mt-0.5">
                  {EVENT_INFO.institution}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-3 border-t border-off-white/15">
              <CalendarDays className="h-5 w-5 text-sunny-yellow shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs uppercase tracking-wider text-off-white/60 font-semibold">
                  Confirmed Dates
                </p>
                <p className="text-sm font-medium text-white mt-0.5">
                  {EVENT_INFO.datesLabel} ({EVENT_INFO.timezone})
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-off-white/15">
              <div className="flex items-center gap-2 text-sm text-off-white/85">
                <Layers className="h-4 w-4 text-sunny-yellow shrink-0" aria-hidden="true" />
                <span>Software Track</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-off-white/85">
                <Cpu className="h-4 w-4 text-sunny-yellow shrink-0" aria-hidden="true" />
                <span>Hardware Track</span>
              </div>
            </div>
          </div>

          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6">
            <h3 className="font-display text-lg font-bold text-charcoal">
              Accuracy Notice
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-ink-muted leading-relaxed">
              This platform intentionally omits unverified past-edition figures, prize amounts,
              sponsor lists, and institutional policies until officially provided and approved by{" "}
              {EVENT_INFO.institution}.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
