import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchEventBySlug } from "@/lib/server-api";
import { EventDetailView } from "@/components/events/EventDetailView";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);
  if (!event) {
    return { title: "Event not found" };
  }
  return {
    title: event.name,
    description: `${event.name} at ${EVENT_INFO.name}, ${EVENT_INFO.institution}. ${event.short_summary || "Details to be announced."}`,
    openGraph: {
      title: `${event.name} — ${EVENT_INFO.name}`,
      description: `${event.short_summary || "Details to be announced."} · ${EVENT_INFO.datesLabel}`,
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);
  if (!event) {
    notFound();
  }
  return <EventDetailView event={event} />;
}
