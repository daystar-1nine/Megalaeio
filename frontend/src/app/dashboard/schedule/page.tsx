"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ScheduleEntry } from "@/lib/types";
import { ScheduleView } from "@/components/schedule/ScheduleView";
import { ButtonLink } from "@/components/ui/Button";
import { ErrorState, LoadingState } from "@/components/ui/DataState";

export default function PersonalSchedulePage() {
  const { user, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [regCount, setRegCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    apiFetch<{ entries: ScheduleEntry[]; registered_event_count: number }>(
      "/api/schedules/personal",
      { cache: "no-store" }
    )
      .then((res) => {
        if (!active) return;
        setEntries(res.entries);
        setRegCount(res.registered_event_count);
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

  if (authLoading || (user && loading)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <LoadingState label="Loading personal schedule..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-charcoal">Personal Schedule</h1>
        <p className="text-ink-muted">Sign in to view timings for your registered competitions.</p>
        <ButtonLink href="/login?next=/dashboard/schedule" variant="primary">
          Sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-charcoal">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Dashboard
      </Link>
      <div>
        <h1 className="font-display text-4xl font-bold text-charcoal">Personal Schedule</h1>
        <p className="text-sm text-ink-muted mt-1">
          Showing published schedule entries across your {regCount} active registration
          {regCount === 1 ? "" : "s"}.
        </p>
      </div>
      {error ? <ErrorState description={error} /> : <ScheduleView entries={entries} />}
    </div>
  );
}
