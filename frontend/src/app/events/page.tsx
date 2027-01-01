import { Suspense } from "react";
import type { Metadata } from "next";
import { fetchEventsData } from "@/lib/server-api";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { LoadingState } from "@/components/ui/DataState";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events Catalogue",
  description: `Browse the poster-listed competitions for ${EVENT_INFO.name} at ${EVENT_INFO.institution}.`,
};

export default async function EventsPage() {
  const { events, categories, ok } = await fetchEventsData();

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          {EVENT_INFO.name} · {EVENT_INFO.datesLabel}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Competitions
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          All ten competition records reflect the supplied event poster. Powerlifting and Arm
          Wrestling remain individually manageable events while preserving their poster grouping.
          Unconfirmed details remain labeled as to be announced.
        </p>
      </div>
      <BlueprintReveal className="mb-8" />

      <Suspense fallback={<LoadingState label="Loading competitions..." />}>
        <EventsBrowser
          initialEvents={events}
          initialCategories={categories}
          initialOk={ok}
        />
      </Suspense>
    </div>
  );
}
