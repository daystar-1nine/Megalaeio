import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import {
  fetchAnnouncements,
  fetchEventsData,
  fetchGallery,
  fetchSchedules,
  fetchSponsors,
} from "@/lib/server-api";
import { HeroSection } from "@/components/home/HeroSection";
import { MegahackBand } from "@/components/home/MegahackBand";
import { EventHighlights } from "@/components/home/EventHighlights";
import { SchedulePreview } from "@/components/home/SchedulePreview";
import { ButtonLink } from "@/components/ui/Button";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [eventsData, scheduleData, sponsors, gallery, announcements] = await Promise.all([
    fetchEventsData(),
    fetchSchedules(),
    fetchSponsors(),
    fetchGallery(),
    fetchAnnouncements(),
  ]);

  return (
    <>
      <HeroSection />
      <MegahackBand />

      {/* Published organizer announcements only */}
      {announcements.length > 0 && (
        <section aria-label="Published announcements" className="bg-warning-bg border-b border-warning/40">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-4 flex items-start gap-3">
            <Megaphone className="h-5 w-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-ink">
              <strong className="font-semibold">{announcements[0].title}:</strong>{" "}
              <span className="text-ink-muted">{announcements[0].content}</span>
            </div>
          </div>
        </section>
      )}

      <EventHighlights events={eventsData.events} />
      <SchedulePreview entries={scheduleData.entries} />

      {/* Show Sponsors section ONLY when approved sponsor records exist */}
      {sponsors.length > 0 && (
        <section aria-labelledby="sponsors-home-heading" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 id="sponsors-home-heading" className="font-display text-3xl font-bold text-charcoal">
              Approved Sponsors
            </h2>
            <Link href="/sponsors" className="text-sm font-semibold text-electric-blue hover:underline">
              View sponsors
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {sponsors.map((sp) => (
              <div
                key={sp.id}
                className="border-2 border-charcoal bg-surface p-5 rounded-[4px] flex flex-col items-center justify-center text-center min-h-[110px]"
              >
                {sp.logo_url ? (
                  <img
                    src={sp.logo_url}
                    alt={`${sp.name} logo`}
                    className="max-h-12 w-auto object-contain mb-2"
                  />
                ) : null}
                <p className="font-display font-semibold text-charcoal text-sm">{sp.name}</p>
                {sp.tier && <p className="text-xs text-ink-muted mt-0.5">{sp.tier}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Show Gallery section ONLY when approved photographs exist */}
      {gallery.length > 0 && (
        <section aria-labelledby="gallery-home-heading" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 border-t border-border">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 id="gallery-home-heading" className="font-display text-3xl font-bold text-charcoal">
              Approved Gallery
            </h2>
            <Link href="/gallery" className="text-sm font-semibold text-electric-blue hover:underline">
              Open gallery
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {gallery.slice(0, 3).map((item) => (
              <figure key={item.id} className="border-2 border-charcoal bg-surface overflow-hidden rounded-[4px]">
                <img src={item.image_url} alt={item.alt_text} className="aspect-[16/10] w-full object-cover" />
                <figcaption className="p-3 text-xs font-medium text-charcoal">{item.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Purposeful Closing Call to Action */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="border-2 border-charcoal bg-surface rounded-[4px] shadow-[6px_6px_0_0_#151922] p-8 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative overflow-hidden">
          <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-24 modular-stud-strip opacity-40 pointer-events-none" aria-hidden="true" />
          <div className="max-w-2xl relative">
            <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-2">
              {EVENT_INFO.datesLabel} · Palghar
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-charcoal tracking-tight">
              Prepare your team for {EVENT_INFO.name}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
              Browse the poster-listed competitions and check back as official rules,
              eligibility criteria, fees, and registration windows are published by{" "}
              {EVENT_INFO.institution}.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 relative shrink-0">
            <ButtonLink href="/events" variant="primary" size="lg">
              Browse Competitions <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary" size="lg">
              Contact Coordinators
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
