import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { EventRecord } from "@/lib/types";
import { EventCardVisual } from "@/components/events/EventCardVisual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatRegistrationStatusLabel } from "@/lib/format";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { SectionReveal } from "@/components/motion/SectionReveal";

const ACCENT_BORDER: Record<string, string> = {
  red: "hover:border-brick-red focus-within:border-brick-red",
  blue: "hover:border-electric-blue focus-within:border-electric-blue",
  yellow: "hover:border-sunny-yellow-hover focus-within:border-sunny-yellow-hover",
};

const ACCENT_BAR: Record<string, string> = {
  red: "bg-brick-red",
  blue: "bg-electric-blue",
  yellow: "bg-sunny-yellow",
};

/**
 * Varied editorial layout for the confirmed poster competitions (avoiding uniform 3-column card spam).
 * Displays only backend-stored competition records with zero invented descriptions or prizes.
 */
export function EventHighlights({ events }: { events: EventRecord[] }) {
  const lead = events.slice(0, 2);
  const rest = events.slice(2);

  return (
    <section
      aria-labelledby="events-heading"
      className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-16 lg:py-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
            Competition Catalogue
          </p>
          <h2
            id="events-heading"
            className="font-display text-3xl sm:text-4xl font-bold text-charcoal tracking-tight"
          >
            Poster-Listed Competitions
          </h2>
        </div>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-blue hover:text-electric-blue-dark whitespace-nowrap"
        >
          View all events <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <BlueprintReveal className="mb-10" />

      {events.length === 0 ? (
        <div className="border-2 border-dashed border-border bg-surface p-8 rounded-[4px] text-sm text-ink-muted">
          Event catalogue data is currently unavailable. Please check back shortly or ensure the API server is running.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Editorial Lead Pair (asymmetric 7/5 split) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {lead.map((ev, idx) => (
              <SectionReveal
                key={ev.id}
                delay={idx * 0.06}
                className={idx === 0 ? "lg:col-span-7" : "lg:col-span-5"}
              >
                <Link
                  href={`/events/${ev.slug}`}
                  className={`group flex flex-col h-full bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden transition-[transform,border-color] duration-200 hover:-translate-y-0.5 ${ACCENT_BORDER[ev.accent_color] || ""}`}
                >
                  <div className={`h-1.5 w-full ${ACCENT_BAR[ev.accent_color] || "bg-electric-blue"}`} aria-hidden="true" />
                  <div className="grid grid-cols-1 sm:grid-cols-12 flex-1">
                    <div className="sm:col-span-5 aspect-[16/10] sm:aspect-auto sm:min-h-[180px] border-b sm:border-b-0 sm:border-r border-border">
                      <EventCardVisual visualKey={ev.visual_key} accentColor={ev.accent_color} />
                    </div>
                    <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                      <div>
                        <span className="font-mono text-[11px] font-semibold text-ink-subtle">
                          0{ev.display_order}
                        </span>
                        <h3 className="mt-1 font-display text-2xl font-bold text-charcoal group-hover:text-electric-blue transition-colors">
                          {ev.name}
                        </h3>
                        <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                          {ev.short_summary || "Details to be announced."}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                        <StatusBadge
                          status={ev.registration_status}
                          label={formatRegistrationStatusLabel(ev.registration_status)}
                        />
                        <span className="text-xs font-semibold text-charcoal inline-flex items-center gap-1">
                          Details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </SectionReveal>
            ))}
          </div>

          {/* Structured Index List for remaining 8 competitions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t-2 border-l-2 border-charcoal bg-surface">
            {rest.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="group flex flex-col border-r-2 border-b-2 border-charcoal hover:bg-off-white transition-colors"
              >
                <div className="aspect-[16/9] border-b border-border overflow-hidden">
                  <EventCardVisual visualKey={ev.visual_key} accentColor={ev.accent_color} />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-ink-subtle">
                        {String(ev.display_order).padStart(2, "0")}
                      </span>
                      {ev.poster_group && (
                        <span className="text-[10px] font-semibold text-brick-red">
                          Grouped on poster
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-charcoal group-hover:text-electric-blue transition-colors leading-snug">
                      {ev.name}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/80">
                    <span className="text-xs font-medium text-ink-muted">
                      {formatRegistrationStatusLabel(ev.registration_status)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-charcoal group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
