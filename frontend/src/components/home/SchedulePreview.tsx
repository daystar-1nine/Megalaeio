import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import type { ScheduleEntry } from "@/lib/types";
import { formatDayDate } from "@/lib/format";
import { EVENT_INFO } from "@/lib/config";

export function SchedulePreview({ entries }: { entries: ScheduleEntry[] }) {
  return (
    <section
      aria-labelledby="schedule-preview-heading"
      className="bg-surface border-y-2 border-charcoal"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1.5">
              {EVENT_INFO.datesLabel}
            </p>
            <h2
              id="schedule-preview-heading"
              className="font-display text-3xl font-bold text-charcoal tracking-tight"
            >
              Event Schedule
            </h2>
          </div>
          <Link
            href="/schedule"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-blue hover:text-electric-blue-dark"
          >
            Full schedule <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-2 border-charcoal bg-off-white p-6 rounded-[4px]">
            <CalendarClock className="h-7 w-7 text-brick-red shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-semibold text-charcoal">
                Schedule to be announced
              </h3>
              <p className="text-sm text-ink-muted mt-0.5 max-w-2xl">
                Confirmed dates are {EVENT_INFO.datesLabel}. Individual round timings and venue
                allocations will appear here as soon as organizers publish them.
              </p>
            </div>
          </div>
        ) : (
          <ol className="divide-y divide-border border-2 border-charcoal rounded-[4px]">
            {entries.slice(0, 5).map((entry) => (
              <li key={entry.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                <div className="font-mono text-xs font-semibold text-electric-blue min-w-[160px] shrink-0">
                  <div>{formatDayDate(entry.day_date)}</div>
                  <div className="text-ink-muted">
                    {entry.start_time && entry.end_time
                      ? `${entry.start_time} – ${entry.end_time}`
                      : entry.start_time || "Time TBA"}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-charcoal">{entry.title}</p>
                  {entry.venue && (
                    <p className="text-xs text-ink-muted mt-0.5">{entry.venue.name}</p>
                  )}
                </div>
                {entry.event_slug && (
                  <Link
                    href={`/events/${entry.event_slug}`}
                    className="text-xs font-semibold text-charcoal underline underline-offset-4 hover:text-electric-blue shrink-0"
                  >
                    Event details
                  </Link>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
