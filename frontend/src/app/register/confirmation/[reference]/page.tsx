"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { RegistrationRecord, TicketRecord } from "@/lib/types";
import { formatDateTimeIST, formatMoneyMinor } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";
import { TicketCard } from "@/components/registration/TicketCard";

export default function RegistrationConfirmationPage() {
  const params = useParams<{ reference: string }>();
  const refCode = params?.reference ? decodeURIComponent(params.reference) : "";

  const [reg, setReg] = useState<RegistrationRecord | null>(null);
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [payCfg, setPayCfg] = useState<{ provider: string; enabled: boolean; is_sandbox: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!refCode) return;
    setLoading(true);
    setError(null);
    try {
      const [regRes, cfgRes] = await Promise.all([
        apiFetch<{ registration: RegistrationRecord }>(
          `/api/registrations/${encodeURIComponent(refCode)}`,
          { cache: "no-store" }
        ),
        apiFetch<{ provider: string; enabled: boolean; is_sandbox: boolean }>("/api/payments/config"),
      ]);
      setReg(regRes.registration);
      setTicket(regRes.registration.ticket ?? null);
      setPayCfg(cfgRes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [refCode]);

  useEffect(() => {
    if (!refCode) return;
    let active = true;
    Promise.all([
      apiFetch<{ registration: RegistrationRecord }>(
        `/api/registrations/${encodeURIComponent(refCode)}`,
        { cache: "no-store" }
      ),
      apiFetch<{ provider: string; enabled: boolean; is_sandbox: boolean }>("/api/payments/config"),
    ])
      .then(([regRes, cfgRes]) => {
        if (!active) return;
        setReg(regRes.registration);
        setTicket(regRes.registration.ticket ?? null);
        setPayCfg(cfgRes);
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
  }, [refCode]);

  const handleSandboxPay = async () => {
    if (!reg) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const orderRes = await apiFetch<{ payment: { id: string } }>("/api/payments/orders", {
        method: "POST",
        body: { registration_id: reg.id },
      });
      await apiFetch("/api/payments/sandbox/simulate", {
        method: "POST",
        body: { payment_id: orderRes.payment.id, outcome: "succeeded" },
      });
      setActionMsg("Sandbox payment verified via HMAC webhook. No real money was charged.");
      await load();
    } catch (err) {
      setActionMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleIssueTicket = async () => {
    if (!reg) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const res = await apiFetch<{ ticket: TicketRecord }>("/api/tickets/issue", {
        method: "POST",
        body: { registration_id: reg.id },
      });
      setTicket(res.ticket);
      setActionMsg("Entry pass issued.");
    } catch (err) {
      setActionMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <LoadingState label="Loading registration confirmation..." />
      </div>
    );
  }

  if (error || !reg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 space-y-6">
        <ErrorState
          title="Could not load registration"
          description={error || "Registration not found."}
          onRetry={() => void load()}
        />
        <ButtonLink href="/dashboard" variant="secondary">
          Go to Dashboard
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="bg-surface border-2 border-charcoal rounded-[4px] shadow-[6px_6px_0_0_#151922] overflow-hidden">
        <div className="h-2 bg-success-green" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-8 w-8 text-success-green shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
                Registration Reference Recorded
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal mt-0.5">
                {reg.reference_code}
              </h1>
              <div className="mt-2">
                <StatusBadge
                  status={reg.status}
                  label={reg.status.replace("_", " ").toUpperCase()}
                />
              </div>
            </div>
          </div>

          {actionMsg && <NoticeBanner variant="info">{actionMsg}</NoticeBanner>}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-off-white border border-border rounded-[4px] p-5 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Competition</dt>
              <dd className="font-bold text-charcoal mt-0.5">{reg.event?.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Submitted</dt>
              <dd className="font-medium text-charcoal mt-0.5">{formatDateTimeIST(reg.submitted_at)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Participant</dt>
              <dd className="font-medium text-charcoal mt-0.5">{reg.participant_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Fee Snapshot</dt>
              <dd className="font-medium text-charcoal mt-0.5">
                {formatMoneyMinor(reg.fee_amount_minor_snapshot, reg.currency_snapshot)}
              </dd>
            </div>
            {reg.team && (
              <div className="sm:col-span-2 pt-3 border-t border-border">
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Team: {reg.team.name}
                </dt>
                <dd className="mt-1.5 text-xs text-ink-muted space-y-1">
                  {reg.team.members.map((m) => (
                    <div key={m.id}>
                      {m.full_name} {m.is_captain ? "(Captain)" : ""} — {m.email}
                    </div>
                  ))}
                </dd>
              </div>
            )}
          </dl>

          {reg.status === "awaiting_payment" && (
            <NoticeBanner variant="warning" title="Payment required to confirm">
              {payCfg?.is_sandbox ? (
                <div className="space-y-3 mt-1">
                  <p>
                    <strong>SANDBOX MODE ONLY:</strong> Real payment credentials are not enabled.
                    You may run a server-verified sandbox payment simulation below for testing.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => void handleSandboxPay()} disabled={busy}>
                    {busy ? "Verifying sandbox payment..." : "Simulate Sandbox Payment (No Real Charge)"}
                  </Button>
                </div>
              ) : (
                <p>
                  Online payment integration is not yet active. Please await approved institutional
                  payment instructions.
                </p>
              )}
            </NoticeBanner>
          )}

          {ticket && (
            <TicketCard
              ticket={ticket}
              referenceCode={reg.reference_code}
              eventName={reg.event?.name}
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
            <ButtonLink href="/dashboard" variant="dark">
              View Participant Dashboard
            </ButtonLink>
            {reg.status === "confirmed" && !ticket && (
              <Button variant="secondary" onClick={() => void handleIssueTicket()} disabled={busy}>
                Request QR Entry Pass
              </Button>
            )}
            <Link href="/dashboard/schedule" className="text-sm font-semibold text-electric-blue hover:underline">
              Personal Schedule →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
