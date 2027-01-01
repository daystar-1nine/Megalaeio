"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { PaymentRecord } from "@/lib/types";
import { formatDateTimeIST, formatMoneyMinor } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [cfg, setCfg] = useState<{ provider: string; is_sandbox: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, cfgRes] = await Promise.all([
        apiFetch<{ payments: PaymentRecord[] }>("/api/admin/payments", { cache: "no-store" }),
        apiFetch<{ provider: string; is_sandbox: boolean }>("/api/payments/config"),
      ]);
      setPayments(payRes.payments);
      setCfg(cfgRes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ payments: PaymentRecord[] }>("/api/admin/payments", { cache: "no-store" }),
      apiFetch<{ provider: string; is_sandbox: boolean }>("/api/payments/config"),
    ])
      .then(([payRes, cfgRes]) => {
        if (!active) return;
        setPayments(payRes.payments);
        setCfg(cfgRes);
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

  if (loading) return <LoadingState label="Loading payment records..." />;
  if (error) return <ErrorState description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Payment Management</h1>
        <p className="text-sm text-ink-muted mt-1">
          Current provider adapter: <strong className="font-mono">{cfg?.provider || "none"}</strong>.
        </p>
      </div>

      {cfg?.is_sandbox ? (
        <NoticeBanner variant="warning" title="Sandbox adapter active">
          Transactions marked Sandbox are simulated test records verified through the HMAC webhook
          handler. No real funds were collected.
        </NoticeBanner>
      ) : (
        <NoticeBanner variant="info" title="Live payment gateway not configured">
          Online payments remain disabled until the institution approves a gateway provider,
          settlement account, and refund policy.
        </NoticeBanner>
      )}

      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Order ID</th>
              <th className="px-4 py-3 font-semibold">Ref</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Mode</th>
              <th className="px-4 py-3 font-semibold">Verified At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.provider_order_id || p.id.slice(0, 8)}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-electric-blue">{p.reference_code}</td>
                <td className="px-4 py-3 font-semibold">{formatMoneyMinor(p.amount_minor, p.currency)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} label={p.status} /></td>
                <td className="px-4 py-3 text-xs">{p.is_sandbox ? "Sandbox" : "Live"}</td>
                <td className="px-4 py-3 text-xs text-ink-muted">{p.verified_at ? formatDateTimeIST(p.verified_at) : "—"}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  No payment orders recorded.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
