"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, MapPin } from "lucide-react";
import type { ScheduleEntry } from "@/lib/types";
import { formatDayDate } from "@/lib/format";
import { EVENT_INFO } from "@/lib/config";

export function ScheduleView({ entries }: { entries: ScheduleEntry[] }) {
  const days = Array.from(new Set(entries.map((e) => e.day_date))).sort();
  const [selectedDay, setSelectedDay] = useState<string>(days[0] || EVENT_INFO.startDate);

  if (entries.length === 0) {
    return (
      <div className="border-2 border-charcoal bg-surface p-8 sm:p-10 rounded-[4px] flex flex-col sm:flex-row gap-5 items-start">
        <CalendarClock className="h-9 w-9 text-brick-red shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-display text-2xl font-bold text-charcoal">
            Detailed schedule to be announced
          </h2>
          <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
            MEGALEIO 2027 takes place on <strong>{EVENT_INFO.datesLabel}</strong> ({EVENT_INFO.timezone}).
            Specific opening times, competition rounds, reporting deadlines, and venue assignments
            will be published here once confirmed by the organizing committee.
          </p>
        </div>
      </div>
    );
  }

  const visible = entries.filter((e) => e.day_date === selectedDay);

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Event days" className="flex flex-wrap gap-2">
        {days.map((day, idx) => {
          const active = day === selectedDay;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedDay(day)}
              className={`px-5 py-2.5 text-sm font-semibold rounded-[4px] border-2 transition-colors cursor-pointer ${
                active
                  ? "bg-charcoal text-sunny-yellow border-charcoal"
                  : "bg-surface text-charcoal border-border hover:border-charcoal"
              }`}
            >
              Day {idx + 1}: {formatDayDate(day)}
            </button>
          );
        })}
      </div>

      <ol className="relative border-l-2 border-charcoal pl-6 space-y-5 ml-2">
        {visible.map((entry) => (
          <li key={entry.id} className="relative bg-surface border-2 border-charcoal rounded-[4px] p-5">
            <span
              aria-hidden="true"
              className="absolute -left-[33px] top-6 h-3.5 w-3.5 rounded-full bg-sunny-yellow border-2 border-charcoal"
            />
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold text-electric-blue">
                  {entry.start_time && entry.end_time
                    ? `${entry.start_time} – ${entry.end_time} (${EVENT_INFO.timezone})`
                    : entry.start_time
                      ? `${entry.start_time} (${EVENT_INFO.timezone})`
                      : "Time to be announced"}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-charcoal">{entry.title}</h3>
                {entry.description && (
                  <p className="mt-1.5 text-sm text-ink-muted">{entry.description}</p>
                )}
                {entry.venue && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {entry.venue.name}
                    {entry.venue.building ? `, ${entry.venue.building}` : ""}
                  </p>
                )}
              </div>
              {entry.event_slug && (
                <Link
                  href={`/events/${entry.event_slug}`}
                  className="text-xs font-semibold text-electric-blue hover:underline shrink-0"
                >
                  {entry.event_name || "View event"} →
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
