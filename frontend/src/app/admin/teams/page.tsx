"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Team } from "@/lib/types";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ teams: Team[] }>("/api/admin/teams", { cache: "no-store" });
        setTeams(res.teams);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState label="Loading teams..." />;
  if (error) return <ErrorState description={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Team Management</h1>
        <p className="text-sm text-ink-muted mt-1">{teams.length} registered team{teams.length === 1 ? "" : "s"}.</p>
      </div>
      <div className="space-y-4">
        {teams.length === 0 ? (
          <div className="border-2 border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted rounded-[4px]">
            No team registrations recorded yet.
          </div>
        ) : (
          teams.map((t) => (
            <div key={t.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-charcoal">{t.name}</h2>
                <span className="text-xs font-semibold text-electric-blue">{t.event_name}</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink-muted">
                {t.members.map((m) => (
                  <li key={m.id} className="border border-border bg-off-white p-2.5 rounded-[3px]">
                    <p className="font-semibold text-charcoal">
                      {m.full_name} {m.is_captain ? "(Captain)" : ""}
                    </p>
                    <p>{m.email} · {m.phone}</p>
                    <p>{m.college} ({m.academic_year}, {m.branch})</p>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
