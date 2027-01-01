"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { EventRecord, Venue } from "@/lib/types";
import { formatMoneyMinor } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminEventsPage() {
  const { hasPermission } = useAuth();
  const isAdmin = hasPermission("events:manage");

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<EventRecord | null>(null);

  // Edit form fields
  const [shortSummary, setShortSummary] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [prizeDetails, setPrizeDetails] = useState("");
  const [participationMode, setParticipationMode] = useState("unconfirmed");
  const [minTeam, setMinTeam] = useState("");
  const [maxTeam, setMaxTeam] = useState("");
  const [feeRupees, setFeeRupees] = useState("");
  const [requiresPayment, setRequiresPayment] = useState(false);
  const [capacity, setCapacity] = useState("");
  const [regStatus, setRegStatus] = useState("tba");
  const [isPublished, setIsPublished] = useState(true);
  const [venueId, setVenueId] = useState("");
  const [rulebookUrl, setRulebookUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ events: EventRecord[]; venues: Venue[] }>(
        "/api/admin/events",
        { cache: "no-store" }
      );
      setEvents(data.events);
      setVenues(data.venues);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ events: EventRecord[]; venues: Venue[] }>("/api/admin/events", { cache: "no-store" })
      .then((data) => {
        if (!active) return;
        setEvents(data.events);
        setVenues(data.venues);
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

  const openEdit = (ev: EventRecord) => {
    setEditing(ev);
    setShortSummary(ev.short_summary || "");
    setDescription(ev.description || "");
    setRules(ev.rules || "");
    setEligibility(ev.eligibility || "");
    setPrizeDetails(ev.prize_details || "");
    setParticipationMode(ev.participation_mode);
    setMinTeam(ev.min_team_size !== null ? String(ev.min_team_size) : "");
    setMaxTeam(ev.max_team_size !== null ? String(ev.max_team_size) : "");
    setFeeRupees(ev.registration_fee_minor !== null ? String(ev.registration_fee_minor / 100) : "");
    setRequiresPayment(ev.requires_payment);
    setCapacity(ev.capacity !== null ? String(ev.capacity) : "");
    setRegStatus(ev.registration_status);
    setIsPublished(ev.is_published);
    setVenueId(ev.venue?.id || "");
    setRulebookUrl(ev.rulebook_url || "");
    setNotice(null);
  };

  const handleUploadRulebook = async (file: File) => {
    const fd = new FormData();
    fd.append("kind", "rulebook");
    fd.append("file", file);
    try {
      const res = await apiFetch<{ url: string }>("/api/admin/uploads", {
        method: "POST",
        body: fd,
      });
      setRulebookUrl(res.url);
      setNotice("Rulebook PDF uploaded. Remember to save the event.");
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setNotice(null);
    try {
      const body: Record<string, unknown> = {
        short_summary: shortSummary.trim() || null,
        description: description.trim() || null,
        rules: rules.trim() || null,
        eligibility: eligibility.trim() || null,
        prize_details: prizeDetails.trim() || null,
        participation_mode: participationMode,
        min_team_size: minTeam.trim() ? Number(minTeam) : null,
        max_team_size: maxTeam.trim() ? Number(maxTeam) : null,
        capacity: capacity.trim() ? Number(capacity) : null,
        venue_id: venueId || null,
        rulebook_url: rulebookUrl.trim() || null,
      };
      if (isAdmin) {
        body.registration_fee_minor = feeRupees.trim()
          ? Math.round(Number(feeRupees) * 100)
          : null;
        body.requires_payment = requiresPayment;
        body.registration_status = regStatus;
        body.is_published = isPublished;
      }
      await apiFetch(`/api/admin/events/${editing.id}`, {
        method: "PATCH",
        body,
      });
      setNotice(`Saved changes to ${editing.name}.`);
      setEditing(null);
      await load();
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading events..." />;
  if (error) return <ErrorState description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Event Management</h1>
        <p className="text-sm text-ink-muted mt-1">
          Configure confirmed rules, eligibility, fees, team limits, venues, rulebooks, and
          registration availability without modifying source code.
        </p>
      </div>

      {notice && <NoticeBanner variant="info">{notice}</NoticeBanner>}

      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Event</th>
              <th className="px-4 py-3 font-semibold">Visibility</th>
              <th className="px-4 py-3 font-semibold">Registration</th>
              <th className="px-4 py-3 font-semibold">Fee</th>
              <th className="px-4 py-3 font-semibold text-right">Active</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-charcoal">{ev.name}</p>
                  {ev.poster_group && (
                    <p className="text-[11px] text-brick-red">{ev.poster_group}</p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    status={ev.is_published ? "published" : "draft"}
                    label={ev.is_published ? "Published" : "Hidden"}
                  />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    status={ev.registration_status}
                    label={ev.registration_status.toUpperCase()}
                  />
                </td>
                <td className="px-4 py-3 text-xs text-ink-muted">
                  {formatMoneyMinor(ev.registration_fee_minor, ev.currency)}
                </td>
                <td className="px-4 py-3 text-right font-mono">{ev.active_registrations ?? 0}</td>
                <td className="px-4 py-3 text-right">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(ev)}>
                    Configure
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Configure ${editing?.name || ""}`}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={(e) => void saveEdit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Short summary</label>
            <input
              type="text"
              value={shortSummary}
              onChange={(e) => setShortSummary(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Full description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 text-sm bg-off-white border border-border rounded-[3px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Rules</label>
              <textarea
                rows={3}
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                className="w-full p-2.5 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Eligibility</label>
              <textarea
                rows={3}
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                className="w-full p-2.5 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Participation mode</label>
              <select
                value={participationMode}
                onChange={(e) => setParticipationMode(e.target.value)}
                className="w-full h-10 px-2.5 text-sm bg-off-white border border-border rounded-[3px]"
              >
                <option value="unconfirmed">Unconfirmed / TBA</option>
                <option value="individual">Individual</option>
                <option value="team">Team</option>
                <option value="either">Individual or Team</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Min team size</label>
              <input
                type="number"
                min={1}
                value={minTeam}
                onChange={(e) => setMinTeam(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Max team size</label>
              <input
                type="number"
                min={1}
                value={maxTeam}
                onChange={(e) => setMaxTeam(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Prize details</label>
              <input
                type="text"
                value={prizeDetails}
                onChange={(e) => setPrizeDetails(e.target.value)}
                placeholder="Leave blank for TBA"
                className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Venue</label>
              <select
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="w-full h-10 px-2.5 text-sm bg-off-white border border-border rounded-[3px]"
              >
                <option value="">To be announced</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && (
            <div className="border-t border-border pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Fee (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={feeRupees}
                  onChange={(e) => setFeeRupees(e.target.value)}
                  placeholder="Blank = TBA"
                  className="w-full h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Registration status</label>
                <select
                  value={regStatus}
                  onChange={(e) => setRegStatus(e.target.value)}
                  className="w-full h-10 px-2.5 text-sm bg-off-white border border-border rounded-[3px]"
                >
                  <option value="tba">TBA</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="full">Full</option>
                </select>
              </div>
              <div className="flex flex-col justify-center gap-2 pt-3 text-xs font-semibold">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                  />
                  Published on site
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={requiresPayment}
                    onChange={(e) => setRequiresPayment(e.target.checked)}
                  />
                  Requires online payment
                </label>
              </div>
            </div>
          )}

          <div className="border-t border-border pt-3 space-y-2">
            <label className="block text-xs font-semibold text-charcoal">Rulebook PDF upload</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadRulebook(file);
                }}
                className="text-xs"
              />
              {rulebookUrl && (
                <span className="text-xs font-mono text-success-green truncate max-w-[260px]">
                  {rulebookUrl}
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Event"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
