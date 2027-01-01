import { Suspense } from "react";
import type { Metadata } from "next";
import { fetchEventsData } from "@/lib/server-api";
import { RegistrationFlow } from "@/components/registration/RegistrationFlow";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { LoadingState } from "@/components/ui/DataState";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Registration",
  description: `Register for ${EVENT_INFO.name} competitions at ${EVENT_INFO.institution}.`,
};

export default async function RegisterPage() {
  const { events } = await fetchEventsData();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          {EVENT_INFO.name} · {EVENT_INFO.datesLabel}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Registration
        </h1>
        <p className="mt-2 text-base text-ink-muted">
          Complete the steps below to submit an individual or team entry for an open competition.
        </p>
      </div>
      <BlueprintReveal className="mb-8" />

      <Suspense fallback={<LoadingState label="Preparing registration form..." />}>
        <RegistrationFlow initialEvents={events} />
      </Suspense>
    </div>
  );
}
