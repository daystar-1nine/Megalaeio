"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { EventRecord, ScheduleEntry, Venue } from "@/lib/types";
import { formatDayDate } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminSchedulesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("schedules:manage");

  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [title, setTitle] = useState("");
  const [eventId, setEventId] = useState("");
  const [venueId, setVenueId] = useState("");
  const [dayDate, setDayDate] = useState("2027-02-26");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [conflicts, setConflicts] = useState<Array<{ title: string; reason: string; start_time: string; end_time: string }>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [schRes, evRes] = await Promise.all([
        apiFetch<{ entries: ScheduleEntry[] }>("/api/admin/schedules", { cache: "no-store" }),
        apiFetch<{ events: EventRecord[]; venues: Venue[] }>("/api/admin/events", { cache: "no-store" }).catch(() => ({
          events: [],
          venues: [],
        })),
      ]);
      setEntries(schRes.entries);
      setEvents(evRes.events);
      setVenues(evRes.venues);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ entries: ScheduleEntry[] }>("/api/admin/schedules", { cache: "no-store" }),
      apiFetch<{ events: EventRecord[]; venues: Venue[] }>("/api/admin/events", { cache: "no-store" }).catch(() => ({
        events: [],
        venues: [],
      })),
    ])
      .then(([schRes, evRes]) => {
        if (!active) return;
        setEntries(schRes.entries);
        setEvents(evRes.events);
        setVenues(evRes.venues);
        setError(null);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setConflicts([]);
    try {
      const res = await apiFetch<{
        entry: ScheduleEntry;
        conflicts: Array<{ title: string; reason: string; start_time: string; end_time: string }>;
      }>("/api/admin/schedules", {
        method: "POST",
        body: {
          title: title.trim(),
          event_id: eventId || null,
          venue_id: venueId || null,
          day_date: dayDate,
          start_time: startTime ? `${startTime}:00` : null,
          end_time: endTime ? `${endTime}:00` : null,
          is_published: isPublished,
        },
      });
      setConflicts(res.conflicts || []);
      setNotice(
        res.conflicts?.length
          ? "Schedule entry saved WITH overlap warnings below."
          : "Schedule entry created."
      );
      setTitle("");
      await load();
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  if (loading) return <LoadingState label="Loading schedules..." />;
  if (error) return <ErrorState description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Schedule Management</h1>
        <p className="text-sm text-ink-muted mt-1">
          Detects overlapping venue or event assignments before publishing.
        </p>
      </div>

      {notice && <NoticeBanner variant={conflicts.length ? "warning" : "success"}>{notice}</NoticeBanner>}
      {conflicts.length > 0 && (
        <div className="border-2 border-warning bg-warning-bg p-4 rounded-[4px] text-sm">
          <p className="font-bold text-warning mb-1">Potential schedule conflicts detected:</p>
          <ul className="list-disc pl-5 text-ink-muted">
            {conflicts.map((c, idx) => (
              <li key={idx}>
                <strong>{c.title}</strong> ({c.start_time}–{c.end_time}) — {c.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {canManage && (
        <form onSubmit={(e) => void handleCreate(e)} className="bg-surface border-2 border-charcoal rounded-[4px] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2 lg:col-span-3">
            <h2 className="font-display text-lg font-bold text-charcoal">Add Schedule Entry</h2>
          </div>
          <input
            type="text"
            required
            placeholder="Session title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
          />
          <select value={eventId} onChange={(e) => setEventId(e.target.value)} className="h-10 px-2.5 text-sm bg-off-white border border-border rounded-[3px]">
            <option value="">General / All</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>
          <select value={venueId} onChange={(e) => setVenueId(e.target.value)} className="h-10 px-2.5 text-sm bg-off-white border border-border rounded-[3px]">
            <option value="">Venue TBA</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          <input type="date" value={dayDate} onChange={(e) => setDayDate(e.target.value)} className="h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]" />
          <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]" />
          <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]" />
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            Publish immediately
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" variant="primary" size="sm">Save Entry</Button>
          </div>
        </form>
      )}

      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Date / Time</th>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Venue</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                  {formatDayDate(entry.day_date)} · {entry.start_time || "TBA"}{entry.end_time ? `–${entry.end_time}` : ""}
                </td>
                <td className="px-4 py-3 font-semibold text-charcoal">{entry.title}</td>
                <td className="px-4 py-3 text-xs text-ink-muted">{entry.venue?.name || "TBA"}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={entry.is_published ? "published" : "draft"} label={entry.is_published ? "Published" : "Draft"} />
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-ink-muted">No schedule entries yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
