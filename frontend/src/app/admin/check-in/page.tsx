"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiClientError } from "@/lib/api";
import type { RegistrationRecord } from "@/lib/types";
import { formatDateTimeIST } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface CheckInReport {
  total_check_ins: number;
  by_event: Array<{ event_id: string; event_name: string; count: number }>;
}

export default function AdminCheckInPage() {
  const [token, setToken] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<Array<RegistrationRecord & { checked_in?: boolean }>>([]);
  const [outcome, setOutcome] = useState<{ kind: "success" | "error" | "warning"; title: string; detail: string } | null>(null);
  const [report, setReport] = useState<CheckInReport | null>(null);
  const [busy, setBusy] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      const data = await apiFetch<CheckInReport>("/api/check-in/report", { cache: "no-store" });
      setReport(data);
    } catch {
      // ignore if report permission missing
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<CheckInReport>("/api/check-in/report", { cache: "no-store" })
      .then((data) => {
        if (active) setReport(data);
      })
      .catch(() => {
        // ignore if report permission missing
      });
    return () => {
      active = false;
    };
  }, []);

  const submitScan = async (payload: { token?: string; reference_code?: string }) => {
    setBusy(true);
    setOutcome(null);
    try {
      const res = await apiFetch<{
        status: string;
        registration: RegistrationRecord;
        check_in: { checked_in_at: string };
      }>("/api/check-in/scan", {
        method: "POST",
        body: payload,
      });
      setOutcome({
        kind: "success",
        title: `Checked in: ${res.registration.participant_name}`,
        detail: `${res.registration.reference_code} · ${res.registration.event?.name || ""} · ${formatDateTimeIST(res.check_in.checked_in_at)}`,
      });
      setToken("");
      setManualRef("");
      await loadReport();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "duplicate_check_in") {
        setOutcome({
          kind: "warning",
          title: "Duplicate scan detected",
          detail: err.message,
        });
      } else {
        setOutcome({
          kind: "error",
          title: "Check-in rejected",
          detail: (err as Error).message,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const runLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupQuery.trim().length < 3) return;
    try {
      const res = await apiFetch<{ results: Array<RegistrationRecord & { checked_in?: boolean }> }>(
        `/api/check-in/lookup?q=${encodeURIComponent(lookupQuery.trim())}`
      );
      setLookupResults(res.results);
    } catch (err) {
      setOutcome({ kind: "error", title: "Lookup failed", detail: (err as Error).message });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Check-in Desk</h1>
        <p className="text-sm text-ink-muted mt-1">
          Online server-verified atomic check-in. Duplicate scans are rejected transactionally.
          (Offline check-in is not claimed or enabled.)
        </p>
      </div>

      {outcome && (
        <NoticeBanner variant={outcome.kind} title={outcome.title}>
          {outcome.detail}
        </NoticeBanner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (token.trim()) void submitScan({ token: token.trim() });
            }}
            className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-3"
          >
            <h2 className="font-display text-xl font-bold text-charcoal">Verify QR Token</h2>
            <p className="text-xs text-ink-muted">
              Paste or scan from a USB/HID QR scanner directly into the field below.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Opaque 64-char verification token"
                className="flex-1 h-11 px-3 font-mono text-xs bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
              />
              <Button type="submit" variant="primary" disabled={busy || !token.trim()}>
                Verify &amp; Check In
              </Button>
            </div>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualRef.trim()) void submitScan({ reference_code: manualRef.trim() });
            }}
            className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-3"
          >
            <h2 className="font-display text-xl font-bold text-charcoal">Manual Reference Check-in</h2>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                placeholder="e.g., MGL27-AB12CD34"
                className="flex-1 h-11 px-3 font-mono text-sm uppercase bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
              />
              <Button type="submit" variant="dark" disabled={busy || !manualRef.trim()}>
                Check In
              </Button>
            </div>
          </form>

          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-charcoal">Manual Lookup</h2>
            <form onSubmit={(e) => void runLookup(e)} className="flex gap-2.5">
              <input
                type="search"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Name, email, or reference (min 3 chars)"
                className="flex-1 h-10 px-3 text-sm bg-off-white border border-border rounded-[3px]"
              />
              <Button type="submit" variant="secondary" size="sm">
                Search
              </Button>
            </form>
            {lookupResults.length > 0 && (
              <ul className="divide-y divide-border border border-border rounded-[3px]">
                {lookupResults.map((r) => (
                  <li key={r.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-charcoal">{r.participant_name} ({r.reference_code})</p>
                      <p className="text-ink-muted">{r.event?.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={r.checked_in ? "used" : r.status}
                        label={r.checked_in ? "Checked In" : r.status}
                      />
                      {!r.checked_in && r.status === "confirmed" && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => void submitScan({ reference_code: r.reference_code })}
                        >
                          Check In
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-charcoal">Check-in Totals</h2>
            <p className="font-display text-4xl font-bold text-electric-blue tabular-nums">
              {report?.total_check_ins ?? 0}
            </p>
            <ul className="divide-y divide-border text-xs">
              {report?.by_event.map((row) => (
                <li key={row.event_id} className="py-2 flex items-center justify-between">
                  <span className="text-charcoal font-medium">{row.event_name}</span>
                  <span className="font-mono font-bold">{row.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
