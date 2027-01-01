"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { TicketRecord } from "@/lib/types";
import { formatDateTimeIST } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ tickets: TicketRecord[] }>("/api/admin/tickets", { cache: "no-store" });
      setTickets(res.tickets);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ tickets: TicketRecord[] }>("/api/admin/tickets", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        setTickets(res.tickets);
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

  const revoke = async (ticketId: string) => {
    setNotice(null);
    try {
      await apiFetch(`/api/tickets/${ticketId}/revoke`, { method: "POST" });
      setNotice("Ticket revoked.");
      await load();
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  if (loading) return <LoadingState label="Loading QR tickets..." />;
  if (error) return <ErrorState description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">QR Ticket Management</h1>
        <p className="text-sm text-ink-muted mt-1">
          Raw verification tokens are never stored at rest. Only SHA-256 digests and short hints appear here.
        </p>
      </div>
      {notice && <NoticeBanner variant="info">{notice}</NoticeBanner>}
      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Hint</th>
              <th className="px-4 py-3 font-semibold">Reference</th>
              <th className="px-4 py-3 font-semibold">Event</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Issued</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tickets.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-mono text-xs">••••{t.token_hint}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-electric-blue">{t.reference_code}</td>
                <td className="px-4 py-3">{t.event_name}</td>
                <td className="px-4 py-3"><StatusBadge status={t.status} label={t.status} /></td>
                <td className="px-4 py-3 text-xs text-ink-muted">{formatDateTimeIST(t.issued_at)}</td>
                <td className="px-4 py-3 text-right">
                  {t.status === "active" && (
                    <Button variant="danger" size="sm" onClick={() => void revoke(t.id)}>
                      Revoke
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  No QR tickets issued yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
