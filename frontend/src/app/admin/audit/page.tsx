"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { AuditLogRecord } from "@/lib/types";
import { formatDateTimeIST } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ logs: AuditLogRecord[] }>("/api/admin/audit-logs", { cache: "no-store" });
        setLogs(res.logs);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState label="Loading audit logs..." />;
  if (error) return <ErrorState description={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Audit &amp; Administrative Activity</h1>
        <p className="text-sm text-ink-muted mt-1">
          Non-sensitive trail of authentication, registration, payment webhook, ticket, and organizer actions.
        </p>
      </div>
      <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-off-white border-b border-border uppercase text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Timestamp (IST)</th>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Actor</th>
              <th className="px-4 py-3 font-semibold">Target</th>
              <th className="px-4 py-3 font-semibold">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 whitespace-nowrap text-ink-muted">{formatDateTimeIST(log.created_at)}</td>
                <td className="px-4 py-3 font-mono font-semibold text-charcoal">{log.action}</td>
                <td className="px-4 py-3">{log.actor_email || "system"}</td>
                <td className="px-4 py-3 font-mono text-ink-muted">
                  {log.target_type}{log.target_id ? `:${log.target_id.slice(0, 12)}` : ""}
                </td>
                <td className="px-4 py-3 font-mono text-ink-subtle">{log.ip_address || "—"}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-muted">
                  No audit events logged yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
