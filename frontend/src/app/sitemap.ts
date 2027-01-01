import type { MetadataRoute } from "next";
import { EVENT_INFO } from "@/lib/config";
import { fetchEventsData } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = EVENT_INFO.siteUrl.replace(/\/$/, "");
  const staticPaths = [
    "",
    "/events",
    "/schedule",
    "/sponsors",
    "/about",
    "/gallery",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
  ];
  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : p === "/events" ? 0.9 : 0.7,
  }));

  const { events } = await fetchEventsData();
  for (const ev of events) {
    entries.push({
      url: `${base}/events/${ev.slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }
  return entries;
}
