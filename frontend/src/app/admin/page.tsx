"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { DashboardStats } from "@/lib/types";
import { formatDateTimeIST, formatMoneyMinor } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/ui/DataState";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<DashboardStats>("/api/admin/dashboard", { cache: "no-store" });
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<DashboardStats>("/api/admin/dashboard", { cache: "no-store" })
      .then((data) => {
        if (!active) return;
        setStats(data);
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

  if (loading) return <LoadingState label="Loading operational metrics..." />;
  if (error || !stats) return <ErrorState description={error || "Failed to load dashboard."} onRetry={() => void load()} />;

  const kpis = [
    { label: "Total Active Registrations", value: stats.total_registrations },
    { label: "Confirmed Registrations", value: stats.confirmed_registrations },
    { label: "Pending Payments", value: stats.pending_payments_count },
    { label: "Confirmed Payments", value: formatMoneyMinor(stats.confirmed_payment_minor) },
    { label: "Completed Check-ins", value: stats.total_check_ins },
    { label: "Managed Events", value: stats.events_count },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Operational Dashboard</h1>
        <p className="text-sm text-ink-muted mt-1">
          Live metrics queried directly from the database. Zero fabricated figures.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface border-2 border-charcoal rounded-[4px] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              {k.label}
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-charcoal tabular-nums">
              {k.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-charcoal">Registrations by Event</h2>
            <Link href="/admin/events" className="text-xs font-semibold text-electric-blue hover:underline">
              Manage events
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.registrations_by_event.map((row) => (
                  <tr key={row.event_id}>
                    <td className="px-4 py-3 font-medium text-charcoal">{row.name}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.registration_status} label={row.registration_status.toUpperCase()} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">{row.count}</td>
                  </tr>
                ))}
                {stats.registrations_by_event.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-ink-muted">
                      No assigned events found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-charcoal">Recent Activity</h2>
            <Link href="/admin/audit" className="text-xs font-semibold text-electric-blue hover:underline">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-border text-xs">
            {stats.recent_activity.map((log) => (
              <li key={log.id} className="px-4 py-3">
                <p className="font-semibold text-charcoal font-mono">{log.action}</p>
                <p className="text-ink-muted mt-0.5">
                  {log.actor_email || "system"} · {formatDateTimeIST(log.created_at)}
                </p>
              </li>
            ))}
            {stats.recent_activity.length === 0 && (
              <li className="px-4 py-6 text-center text-ink-muted">No recent audit entries.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
