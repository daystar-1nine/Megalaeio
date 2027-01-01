"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { EventCategory, EventRecord } from "@/lib/types";
import { formatMoneyMinor, formatRegistrationStatusLabel, formatTeamPolicy } from "@/lib/format";
import { EventCardVisual } from "@/components/events/EventCardVisual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState } from "@/components/ui/DataState";
import { Button } from "@/components/ui/Button";

export function EventsBrowser({
  initialEvents,
  initialCategories,
  initialOk,
}: {
  initialEvents: EventRecord[];
  initialCategories: EventCategory[];
  initialOk: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [events, setEvents] = useState<EventRecord[]>(initialEvents);
  const [categories, setCategories] = useState<EventCategory[]>(initialCategories);
  const [error, setError] = useState<string | null>(
    initialOk ? null : "Could not load competition records from the server."
  );
  const [loading, setLoading] = useState(false);

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";

  const [draftQuery, setDraftQuery] = useState<{ base: string; value: string } | null>(null);
  const searchInput = draftQuery && draftQuery.base === q ? draftQuery.value : q;

  const updateParams = useCallback(
    (next: { q?: string; category?: string; status?: string }) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(next)) {
        if (v && v.trim()) {
          params.set(k, v.trim());
        } else {
          params.delete(k);
        }
      }
      const qs = params.toString();
      router.replace(qs ? `/events?${qs}` : "/events", { scroll: false });
    },
    [router, searchParams]
  );

  // Sync from backend when user retries after an offline initial load
  const reloadFromApi = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ events: EventRecord[]; categories: EventCategory[] }>(
        "/api/events"
      );
      setEvents(data.events);
      setCategories(data.categories);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Client-side filter over authoritative backend event records for instant feedback
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return events.filter((ev) => {
      if (category && ev.category?.slug !== category) return false;
      if (status && ev.registration_status !== status) return false;
      if (query) {
        const hay = `${ev.name} ${ev.short_summary || ""} ${ev.poster_group || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [events, q, category, status]);

  const hasFilters = Boolean(q || category || status);

  return (
    <div className="space-y-8">
      {/* Filter toolbar */}
      <div className="bg-surface border-2 border-charcoal rounded-[4px] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-5">
            <label htmlFor="event-search" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Search competitions
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="event-search"
                type="search"
                value={searchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraftQuery({ base: q, value: val });
                  updateParams({ q: val });
                }}
                placeholder="Search by event name (e.g., Robomaze, Bridge It)"
                className="w-full h-11 pl-9 pr-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="event-category" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Category / Grouping
            </label>
            <select
              id="event-category"
              value={category}
              onChange={(e) => updateParams({ category: e.target.value })}
              className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
            >
              <option value="">All events</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="event-status" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Registration status
            </label>
            <select
              id="event-status"
              value={status}
              onChange={(e) => updateParams({ status: e.target.value })}
              className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
            >
              <option value="">Any status</option>
              <option value="open">Registration Open</option>
              <option value="tba">Details to be announced</option>
              <option value="closed">Registration Closed</option>
              <option value="full">Capacity Full</option>
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            {hasFilters && (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setDraftQuery(null);
                  router.replace("/events", { scroll: false });
                }}
                aria-label="Clear filters"
                className="w-full md:w-11 md:px-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span className="md:sr-only">Clear</span>
              </Button>
            )}
          </div>
        </div>

        <p className="text-xs font-medium text-ink-muted" aria-live="polite">
          Showing {filtered.length} of {events.length} published competition{events.length === 1 ? "" : "s"}.
        </p>
      </div>

      {error && (
        <ErrorState
          title="Unable to load events"
          description={error}
          onRetry={() => void reloadFromApi()}
        />
      )}

      {!error && !loading && filtered.length === 0 && (
        <EmptyState
          title="No competitions match your filters"
          description="Try clearing your search query or choosing a different status filter."
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setDraftQuery(null);
                  router.replace("/events", { scroll: false });
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      )}

      {!error && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ev) => (
            <article
              key={ev.id}
              className="flex flex-col bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 focus-within:border-electric-blue"
            >
              <Link href={`/events/${ev.slug}`} className="block aspect-[16/9] border-b border-border overflow-hidden">
                <EventCardVisual visualKey={ev.visual_key} accentColor={ev.accent_color} />
              </Link>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-mono text-[11px] font-semibold text-ink-subtle">
                      NO. {String(ev.display_order).padStart(2, "0")}
                    </span>
                    <StatusBadge
                      status={ev.registration_status}
                      label={formatRegistrationStatusLabel(ev.registration_status)}
                    />
                  </div>
                  <h2 className="font-display text-xl font-bold text-charcoal leading-snug">
                    <Link href={`/events/${ev.slug}`} className="hover:text-electric-blue transition-colors">
                      {ev.name}
                    </Link>
                  </h2>
                  {ev.poster_group && (
                    <p className="mt-1 text-xs font-semibold text-brick-red">
                      Poster grouping: {ev.poster_group}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                    {ev.short_summary || "Details to be announced."}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-border">
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-ink-subtle font-medium">Participation</dt>
                      <dd className="text-charcoal font-semibold mt-0.5">
                        {formatTeamPolicy(ev.participation_mode, ev.min_team_size, ev.max_team_size)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-subtle font-medium">Fee</dt>
                      <dd className="text-charcoal font-semibold mt-0.5">
                        {formatMoneyMinor(ev.registration_fee_minor, ev.currency)}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex items-center justify-between pt-2">
                    <Link
                      href={`/events/${ev.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-blue hover:text-electric-blue-dark"
                    >
                      View details <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {ev.registration_status === "open" && (
                      <Link
                        href={`/register?event=${ev.slug}`}
                        className="px-3 py-1.5 text-xs font-semibold bg-sunny-yellow text-charcoal border border-charcoal rounded-[3px] hover:bg-sunny-yellow-hover"
                      >
                        Register
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
