import Link from "next/link";
import { ArrowLeft, ArrowRight, Download, MapPin, Phone } from "lucide-react";
import type { EventRecord } from "@/lib/types";
import {
  formatDateTimeIST,
  formatDayDate,
  formatMoneyMinor,
  formatPhoneLink,
  formatRegistrationStatusLabel,
  formatTeamPolicy,
} from "@/lib/format";
import { EventCardVisual } from "@/components/events/EventCardVisual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";

export function EventDetailView({ event }: { event: EventRecord }) {
  const canRegister = event.registration_status === "open";
  const accentBar =
    event.accent_color === "red"
      ? "bg-brick-red"
      : event.accent_color === "yellow"
        ? "bg-sunny-yellow"
        : "bg-electric-blue";

  return (
    <article className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link
        href="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-charcoal mb-6"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to all events
      </Link>

      {/* Header + original emblem / approved banner */}
      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden">
        <div className={`h-2 w-full ${accentBar}`} aria-hidden="true" />
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="font-mono text-xs font-semibold text-ink-subtle">
                  COMPETITION {String(event.display_order).padStart(2, "0")}
                </span>
                <StatusBadge
                  status={event.registration_status}
                  label={formatRegistrationStatusLabel(event.registration_status)}
                />
                {event.poster_group && (
                  <span className="text-xs font-semibold text-brick-red border border-brick-red/35 bg-danger-bg px-2.5 py-0.5 rounded-[3px]">
                    {event.poster_group}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-charcoal tracking-tight">
                {event.name}
              </h1>
              <div className="mt-4 max-w-md">
                <BlueprintReveal colorClass={accentBar} />
              </div>
              <p className="mt-4 text-base text-ink-muted leading-relaxed">
                {event.short_summary || "Official competition details are to be announced."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {canRegister ? (
                <ButtonLink href={`/register?event=${event.slug}`} variant="primary" size="lg">
                  Register for {event.name} <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </ButtonLink>
              ) : (
                <span className="inline-flex items-center px-5 py-3 text-sm font-semibold rounded-[4px] border-2 border-border bg-surface-muted text-ink-muted cursor-not-allowed">
                  {event.registration_status === "closed"
                    ? "Registration closed"
                    : event.registration_status === "full"
                      ? "Event capacity reached"
                      : "Registration opens once announced"}
                </span>
              )}
              {event.rulebook_url && (
                <a
                  href={event.rulebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-[4px] border-2 border-charcoal bg-surface text-charcoal hover:bg-surface-muted"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Rulebook
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-border bg-surface-muted min-h-[220px]">
            {event.banner_url ? (
              <img
                src={event.banner_url}
                alt={`${event.name} approved banner`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[220px]">
                <EventCardVisual visualKey={event.visual_key} accentColor={event.accent_color} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Practical specifications first */}
      <section aria-labelledby="specs-heading" className="mt-10">
        <h2 id="specs-heading" className="font-display text-2xl font-bold text-charcoal mb-4">
          Key Information
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t-2 border-l-2 border-charcoal bg-surface">
          {[
            {
              term: "Participation / Team Size",
              val: formatTeamPolicy(event.participation_mode, event.min_team_size, event.max_team_size),
            },
            {
              term: "Registration Fee",
              val: formatMoneyMinor(event.registration_fee_minor, event.currency),
            },
            {
              term: "Prize Details",
              val: event.prize_details || "Details to be announced",
            },
            {
              term: "Event Venue",
              val: event.venue ? `${event.venue.name}${event.venue.room ? ` (${event.venue.room})` : ""}` : "Details to be announced",
            },
            {
              term: "Registration Opens",
              val: event.registration_opens_at ? formatDateTimeIST(event.registration_opens_at) : "Details to be announced",
            },
            {
              term: "Registration Closes",
              val: event.registration_closes_at ? formatDateTimeIST(event.registration_closes_at) : "Details to be announced",
            },
            {
              term: "Capacity",
              val:
                event.capacity !== null
                  ? event.spots_remaining !== undefined
                    ? `${event.spots_remaining} of ${event.capacity} spots remaining`
                    : `${event.capacity} entries`
                  : "Details to be announced",
            },
            {
              term: "Rulebook",
              val: event.rulebook_url ? "Available above (PDF)" : "To be announced",
            },
          ].map((item) => (
            <div key={item.term} className="p-5 border-r-2 border-b-2 border-charcoal">
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                {item.term}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-charcoal leading-snug">
                {item.val}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Detailed sections */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <section className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-charcoal mb-3">
              Overview &amp; Eligibility
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed whitespace-pre-line">
              {event.description || "A detailed event overview will be published once confirmed by the organizing team."}
            </p>
            <div className="mt-6 pt-5 border-t border-border">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-charcoal mb-2">
                Eligibility
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                {event.eligibility || "Eligibility requirements are to be announced."}
              </p>
            </div>
          </section>

          <section className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-charcoal mb-3">
              Rules &amp; Guidelines
            </h2>
            {event.rules ? (
              <div className="text-sm sm:text-base text-ink-muted leading-relaxed whitespace-pre-line">
                {event.rules}
              </div>
            ) : (
              <NoticeBanner variant="info" title="Rules to be announced">
                Official competition rules and judging criteria have not yet been published. Please check back before registering.
              </NoticeBanner>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          {/* Published Schedule for this event */}
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6">
            <h2 className="font-display text-xl font-bold text-charcoal mb-3">
              Schedule
            </h2>
            {event.schedule_entries && event.schedule_entries.length > 0 ? (
              <ul className="space-y-3 text-sm">
                {event.schedule_entries.map((se) => (
                  <li key={se.id} className="border-l-2 border-electric-blue pl-3">
                    <p className="font-semibold text-charcoal">{se.title}</p>
                    <p className="text-xs text-ink-muted">
                      {formatDayDate(se.day_date)}
                      {se.start_time ? ` · ${se.start_time}${se.end_time ? `–${se.end_time}` : ""}` : " · Time TBA"}
                    </p>
                    {se.venue && (
                      <p className="text-xs text-ink-subtle inline-flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> {se.venue.name}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">
                Individual round timings are to be announced. Event dates: 26–27 February 2027.
              </p>
            )}
          </div>

          {/* Assigned public coordinators */}
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6">
            <h2 className="font-display text-xl font-bold text-charcoal mb-3">
              Coordinators
            </h2>
            {event.coordinators && event.coordinators.length > 0 ? (
              <ul className="space-y-3 text-sm">
                {event.coordinators.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-charcoal">{c.full_name}</p>
                      <p className="text-xs text-ink-subtle capitalize">{c.role_type} coordinator</p>
                    </div>
                    <a
                      href={formatPhoneLink(c.phone)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-electric-blue hover:underline shrink-0"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.phone}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">
                Specific event coordinators are to be announced. For general poster contacts, visit the{" "}
                <Link href="/contact" className="text-electric-blue font-semibold hover:underline">
                  Contact page
                </Link>
                .
              </p>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
