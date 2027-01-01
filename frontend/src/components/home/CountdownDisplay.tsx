"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CalendarDays } from "lucide-react";
import { EVENT_INFO } from "@/lib/config";

interface CountdownState {
  kind: "invalid" | "future_days" | "future_timed" | "event_day" | "in_progress" | "completed";
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  label: string;
}

function getISTDateParts(now: Date): { y: number; m: number; d: number } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: EVENT_INFO.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.format(now).split("-").map(Number);
  return { y: parts[0], m: parts[1], d: parts[2] };
}

function parseDateOnly(dateStr: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

function computeCountdown(now: Date): CountdownState {
  const start = parseDateOnly(EVENT_INFO.startDate);
  const end = parseDateOnly(EVENT_INFO.endDate);
  if (!start || !end) {
    return { kind: "invalid", label: "Event dates are being confirmed." };
  }

  // Confirmed opening time present (e.g. "09:00")
  if (EVENT_INFO.startTime && /^\d{2}:\d{2}(:\d{2})?$/.test(EVENT_INFO.startTime)) {
    const startISO = `${EVENT_INFO.startDate}T${EVENT_INFO.startTime.length === 5 ? `${EVENT_INFO.startTime}:00` : EVENT_INFO.startTime}+05:30`;
    const endISO = `${EVENT_INFO.endDate}T23:59:59+05:30`;
    const startMs = Date.parse(startISO);
    const endMs = Date.parse(endISO);
    const nowMs = now.getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
      if (nowMs > endMs) {
        return { kind: "completed", label: "MEGALEIO 2027 has concluded." };
      }
      if (nowMs >= startMs) {
        return { kind: "in_progress", label: "MEGALEIO 2027 is currently in progress." };
      }
      const diff = Math.max(0, startMs - nowMs);
      const totalSeconds = Math.floor(diff / 1000);
      return {
        kind: "future_timed",
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor((totalSeconds % 86400) / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60,
        label: `Counting down to ${EVENT_INFO.datesLabel} (${EVENT_INFO.timezone})`,
      };
    }
  }

  // Date-based countdown when official opening time has NOT been confirmed
  const todayIST = getISTDateParts(now);
  const todayUtc = Date.UTC(todayIST.y, todayIST.m - 1, todayIST.d);
  const startUtc = Date.UTC(start.y, start.m - 1, start.d);
  const endUtc = Date.UTC(end.y, end.m - 1, end.d);

  if (todayUtc > endUtc) {
    return { kind: "completed", label: "MEGALEIO 2027 has concluded." };
  }
  if (todayUtc >= startUtc && todayUtc <= endUtc) {
    return { kind: "event_day", label: "MEGALEIO 2027 is taking place today." };
  }

  const daysRemaining = Math.max(0, Math.round((startUtc - todayUtc) / 86400000));
  return {
    kind: "future_days",
    days: daysRemaining,
    label: "Days until 26 February 2027 (official opening time to be announced)",
  };
}

const emptySubscribe = () => () => {};

export function CountdownDisplay() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const intervalMs = EVENT_INFO.startTime ? 1000 : 60_000;
    const id = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, []);

  const state = hydrated ? computeCountdown(new Date(nowMs)) : null;

  if (!state) {
    // Hydration-safe static frame matching exact dimensions to prevent CLS
    return (
      <div className="inline-flex items-center gap-4 border-2 border-charcoal bg-surface px-5 py-3.5 rounded-[4px] min-h-[76px]">
        <CalendarDays className="h-6 w-6 text-brick-red shrink-0" aria-hidden="true" />
        <div>
          <p className="font-display text-lg font-bold text-charcoal leading-tight">
            {EVENT_INFO.datesLabel}
          </p>
          <p className="text-xs text-ink-muted">Date countdown loading ({EVENT_INFO.timezone})</p>
        </div>
      </div>
    );
  }

  if (state.kind === "future_timed") {
    const units = [
      { label: "Days", value: state.days ?? 0 },
      { label: "Hours", value: state.hours ?? 0 },
      { label: "Min", value: state.minutes ?? 0 },
      { label: "Sec", value: state.seconds ?? 0 },
    ];
    return (
      <div className="border-2 border-charcoal bg-surface p-4 rounded-[4px] inline-block" aria-live="off">
        <div className="flex items-stretch gap-3 sm:gap-5">
          {units.map((u) => (
            <div key={u.label} className="text-center min-w-[46px]">
              <p className="font-display text-2xl sm:text-3xl font-bold text-charcoal tabular-nums leading-none">
                {String(u.value).padStart(2, "0")}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted mt-1">
                {u.label}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] text-ink-muted border-t border-border pt-2">
          {state.label}
        </p>
      </div>
    );
  }

  if (state.kind === "future_days") {
    return (
      <div className="inline-flex items-center gap-4 border-2 border-charcoal bg-surface px-5 py-3.5 rounded-[4px] shadow-[3px_3px_0_0_#151922] min-h-[76px]">
        <div className="flex items-baseline gap-1.5 border-r-2 border-border pr-4">
          <span className="font-display text-4xl font-bold text-brick-red tabular-nums leading-none">
            {state.days}
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-charcoal">
            {state.days === 1 ? "day" : "days"}
          </span>
        </div>
        <div className="max-w-[230px]">
          <p className="text-xs font-semibold text-charcoal">{EVENT_INFO.datesLabel}</p>
          <p className="text-[11px] text-ink-muted leading-snug mt-0.5">
            Date-based countdown · Start time to be announced ({EVENT_INFO.timezone})
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3 border-2 border-charcoal bg-surface px-5 py-3.5 rounded-[4px]">
      <CalendarDays className="h-5 w-5 text-electric-blue shrink-0" aria-hidden="true" />
      <div>
        <p className="text-sm font-bold text-charcoal">{state.label}</p>
        <p className="text-xs text-ink-muted">{EVENT_INFO.datesLabel}</p>
      </div>
    </div>
  );
}
