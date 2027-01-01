import type { Metadata } from "next";
import { fetchSchedules } from "@/lib/server-api";
import { ScheduleView } from "@/components/schedule/ScheduleView";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Event Schedule",
  description: `Schedule for ${EVENT_INFO.name} (${EVENT_INFO.datesLabel}) at ${EVENT_INFO.institution}.`,
};

export default async function SchedulePage() {
  const { entries } = await fetchSchedules();

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1.5">
          {EVENT_INFO.datesLabel} · {EVENT_INFO.timezone}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Event Schedule
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Published session timings and venues appear below. Signed-in participants can also view a
          personalized schedule filtered to their registered competitions in the Participant Dashboard.
        </p>
      </div>
      <BlueprintReveal className="mb-10" />
      <ScheduleView entries={entries} />
    </div>
  );
}
