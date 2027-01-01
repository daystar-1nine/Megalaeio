"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, LogOut, Megaphone, Ticket as TicketIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AnnouncementRecord, RegistrationRecord, TicketRecord } from "@/lib/types";
import { formatDateTimeIST, formatMoneyMinor } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/DataState";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Dialog } from "@/components/ui/Dialog";
import { TicketCard } from "@/components/registration/TicketCard";

export default function DashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [regs, setRegs] = useState<RegistrationRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [ticketsEnabled, setTicketsEnabled] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<RegistrationRecord | null>(null);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [regRes, tickRes, annRes] = await Promise.all([
        apiFetch<{ registrations: RegistrationRecord[] }>("/api/registrations/mine", { cache: "no-store" }),
        apiFetch<{ tickets_enabled: boolean; tickets: TicketRecord[] }>("/api/tickets/mine", { cache: "no-store" }),
        apiFetch<{ announcements: AnnouncementRecord[] }>("/api/announcements/feed", { cache: "no-store" }),
      ]);
      setRegs(regRes.registrations);
      setTickets(tickRes.tickets);
      setTicketsEnabled(tickRes.tickets_enabled);
      setAnnouncements(annRes.announcements);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    Promise.all([
      apiFetch<{ registrations: RegistrationRecord[] }>("/api/registrations/mine", { cache: "no-store" }),
      apiFetch<{ tickets_enabled: boolean; tickets: TicketRecord[] }>("/api/tickets/mine", { cache: "no-store" }),
      apiFetch<{ announcements: AnnouncementRecord[] }>("/api/announcements/feed", { cache: "no-store" }),
    ])
      .then(([regRes, tickRes, annRes]) => {
        if (!active) return;
        setRegs(regRes.registrations);
        setTickets(tickRes.tickets);
        setTicketsEnabled(tickRes.tickets_enabled);
        setAnnouncements(annRes.announcements);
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
  }, [authLoading, user]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setBusyMsg(null);
    try {
      await apiFetch(`/api/registrations/${encodeURIComponent(cancelTarget.reference_code)}/cancel`, {
        method: "POST",
      });
      setCancelTarget(null);
      setBusyMsg(`Registration ${cancelTarget.reference_code} cancelled.`);
      await loadData();
    } catch (err) {
      setBusyMsg((err as Error).message);
      setCancelTarget(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16">
        <LoadingState label="Checking session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-4xl font-bold text-charcoal">Participant Dashboard</h1>
        <p className="text-base text-ink-muted">
          Sign in to view your registration references, team rosters, personal schedule, and passes.
        </p>
        <div className="flex justify-center gap-3">
          <ButtonLink href="/login?next=/dashboard" variant="primary">
            Sign in
          </ButtonLink>
          <ButtonLink href="/signup?next=/dashboard" variant="secondary">
            Create account
          </ButtonLink>
        </div>
      </div>
    );
  }

  const isStaff = user.roles.some((r) => ["admin", "coordinator", "check_in_staff"].includes(r));

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-charcoal pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1">
            Participant Portal
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal">
            Welcome, {user.full_name}
          </h1>
          <p className="text-sm text-ink-muted mt-1">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/dashboard/schedule" variant="secondary" size="sm">
            <CalendarDays className="h-4 w-4" aria-hidden="true" /> Personal Schedule
          </ButtonLink>
          {isStaff && (
            <ButtonLink href="/admin" variant="dark" size="sm">
              Organizer Console
            </ButtonLink>
          )}
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
          </Button>
        </div>
      </div>

      {busyMsg && <NoticeBanner variant="info">{busyMsg}</NoticeBanner>}
      {error && <ErrorState description={error} onRetry={() => void loadData()} />}
      {loading && <LoadingState label="Loading your records..." />}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Registrations & Tickets */}
          <div className="lg:col-span-8 space-y-8">
            <section aria-labelledby="my-regs-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 id="my-regs-heading" className="font-display text-2xl font-bold text-charcoal">
                  Your Registrations ({regs.length})
                </h2>
                <ButtonLink href="/register" variant="primary" size="sm">
                  Register for event
                </ButtonLink>
              </div>

              {regs.length === 0 ? (
                <EmptyState
                  title="No registrations yet"
                  description="Once competition registration windows open, your submitted entries and reference codes will appear here."
                  action={<ButtonLink href="/events" variant="secondary">Explore Events</ButtonLink>}
                />
              ) : (
                <div className="space-y-4">
                  {regs.map((r) => (
                    <div key={r.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-electric-blue">
                            {r.reference_code}
                          </p>
                          <h3 className="font-display text-xl font-bold text-charcoal">
                            {r.event?.name || "Competition"}
                          </h3>
                          <p className="text-xs text-ink-muted mt-0.5">
                            Submitted {formatDateTimeIST(r.submitted_at)} · Fee:{" "}
                            {formatMoneyMinor(r.fee_amount_minor_snapshot, r.currency_snapshot)}
                          </p>
                        </div>
                        <StatusBadge status={r.status} label={r.status.replace("_", " ")} />
                      </div>

                      {r.team && (
                        <div className="bg-off-white border border-border rounded-[3px] p-3 text-xs text-ink-muted">
                          <strong className="text-charcoal">Team: {r.team.name}</strong> (
                          {r.team.members.length} members)
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
                        <Link
                          href={`/register/confirmation/${encodeURIComponent(r.reference_code)}`}
                          className="text-sm font-semibold text-electric-blue hover:underline"
                        >
                          View details &amp; status →
                        </Link>
                        {r.status !== "cancelled" && r.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(r)}
                            className="text-xs font-semibold text-danger hover:underline ml-auto cursor-pointer"
                          >
                            Cancel registration
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Tickets */}
            <section aria-labelledby="my-tickets-heading" className="space-y-4">
              <h2 id="my-tickets-heading" className="font-display text-2xl font-bold text-charcoal flex items-center gap-2">
                <TicketIcon className="h-5 w-5 text-brick-red" aria-hidden="true" />
                Entry Passes
              </h2>
              {!ticketsEnabled ? (
                <NoticeBanner variant="info">
                  QR entry passes are not currently enabled for this environment. They will appear
                  here once approved by organizers.
                </NoticeBanner>
              ) : tickets.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  No QR passes have been issued yet. Confirmed, eligible registrations can request a
                  pass from their confirmation page.
                </p>
              ) : (
                <div className="space-y-4">
                  {tickets.map((t) => (
                    <TicketCard
                      key={t.id}
                      ticket={t}
                      referenceCode={t.reference_code}
                      eventName={t.event_name}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Announcements */}
          <aside className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl font-bold text-charcoal flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-electric-blue" aria-hidden="true" />
              Announcements
            </h2>
            {announcements.length === 0 ? (
              <div className="border-2 border-dashed border-border bg-surface p-6 rounded-[4px] text-sm text-ink-muted">
                No published announcements yet.
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <article key={a.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-4 space-y-1.5">
                    <h3 className="font-display font-bold text-charcoal">{a.title}</h3>
                    <p className="text-xs text-ink-muted leading-relaxed whitespace-pre-line">
                      {a.content}
                    </p>
                    {a.published_at && (
                      <p className="text-[11px] text-ink-subtle pt-1">
                        {formatDateTimeIST(a.published_at)}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel registration?"
      >
        <p className="text-sm text-ink-muted leading-relaxed">
          Are you sure you want to cancel registration{" "}
          <strong className="text-charcoal">{cancelTarget?.reference_code}</strong> for{" "}
          <strong className="text-charcoal">{cancelTarget?.event?.name}</strong>? Any active QR
          entry pass linked to it will be revoked.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setCancelTarget(null)}>
            Keep registration
          </Button>
          <Button variant="danger" onClick={() => void confirmCancel()}>
            Yes, cancel
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
