"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { ResultRecord } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminResultsPage() {
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ results: ResultRecord[] }>("/api/admin/results", { cache: "no-store" });
        setResults(res.results);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState label="Loading results..." />;
  if (error) return <ErrorState description={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Results Management</h1>
        <p className="text-sm text-ink-muted mt-1">
          Only verified competition scores approved by administrators may be published.
        </p>
      </div>
      {results.length === 0 ? (
        <NoticeBanner variant="info" title="No official results recorded">
          Scoring data is not available prior to the event. No fabricated leaderboards are generated.
        </NoticeBanner>
      ) : (
        <div className="bg-surface border-2 border-charcoal rounded-[4px] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-off-white border-b border-border text-xs uppercase text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Participant / Team</th>
                <th className="px-4 py-3 font-semibold">Score</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{r.event_name}</td>
                  <td className="px-4 py-3 font-mono">{r.rank ?? "—"}</td>
                  <td className="px-4 py-3 font-semibold">{r.participant_or_team_name}</td>
                  <td className="px-4 py-3 font-mono">{r.score ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.is_published ? "published" : "draft"} label={r.is_published ? "Published" : "Draft"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
