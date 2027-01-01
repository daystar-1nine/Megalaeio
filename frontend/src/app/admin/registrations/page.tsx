"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { RegistrationRecord } from "@/lib/types";
import { formatDateTimeIST } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminRegistrationsPage() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission("registrations:export");
  const canManage = hasPermission("registrations:manage");

  const [rows, setRows] = useState<RegistrationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set("q", q.trim());
      if (statusFilter) qs.set("status", statusFilter);
      const data = await apiFetch<{ registrations: RegistrationRecord[]; total: number }>(
        `/api/admin/registrations?${qs.toString()}`,
        { cache: "no-store" }
      );
      setRows(data.registrations);
      setTotal(data.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (q.trim()) qs.set("q", q.trim());
    if (statusFilter) qs.set("status", statusFilter);
    apiFetch<{ registrations: RegistrationRecord[]; total: number }>(
      `/api/admin/registrations?${qs.toString()}`,
      { cache: "no-store" }
    )
      .then((data) => {
        if (!active) return;
        setRows(data.registrations);
        setTotal(data.total);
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
  }, [q, statusFilter]);

  const updateStatus = async (regId: string, status: string) => {
    setNotice(null);
    try {
      await apiFetch(`/api/admin/registrations/${regId}`, {
        method: "PATCH",
        body: { status },
      });
      setNotice("Registration status updated.");
      await load();
    } catch (err) {
      setNotice((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Registration Management</h1>
          <p className="text-sm text-ink-muted mt-1">{total} matching record{total === 1 ? "" : "s"}.</p>
        </div>
        {canExport && (
          <a
            href="/api/admin/registrations/export"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-[4px] border-2 border-charcoal bg-surface text-charcoal hover:bg-surface-muted"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Safe CSV
          </a>
        )}
      </div>

      {notice && <NoticeBanner variant="info">{notice}</NoticeBanner>}

      <div className="bg-surface border-2 border-charcoal rounded-[4px] p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search reference, name, email, or college"
          className="flex-1 h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="awaiting_payment">Awaiting payment</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {loading && <LoadingState label="Loading registrations..." />}
      {error && <ErrorState description={error} onRetry={() => void load()} />}

      {!loading && !error && (
        <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Participant</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                {canManage && <th className="px-4 py-3 font-semibold text-right">Override</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-electric-blue whitespace-nowrap">
                    {r.reference_code}
                  </td>
                  <td className="px-4 py-3 font-medium text-charcoal">{r.event?.name}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-charcoal">{r.participant_name}</p>
                    <p className="text-xs text-ink-muted">{r.participant_email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} label={r.status.replace("_", " ")} />
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                    {formatDateTimeIST(r.submitted_at)}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <select
                        aria-label={`Change status for ${r.reference_code}`}
                        value={r.status}
                        onChange={(e) => void updateStatus(r.id, e.target.value)}
                        className="h-8 px-2 text-xs bg-off-white border border-border rounded-[3px]"
                      >
                        <option value="pending">pending</option>
                        <option value="awaiting_payment">awaiting_payment</option>
                        <option value="confirmed">confirmed</option>
                        <option value="cancelled">cancelled</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                    No registration records exist yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
