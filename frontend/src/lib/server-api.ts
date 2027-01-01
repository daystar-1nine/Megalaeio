import type {
  AnnouncementRecord,
  CoordinatorContact,
  EventCategory,
  EventRecord,
  FAQItem,
  GalleryItem,
  ResultRecord,
  ScheduleEntry,
  SponsorRecord,
} from "@/lib/types";

function serverBase(): string {
  return (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:5000"
  ).replace(/\/$/, "");
}

async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`${serverBase()}${path}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchEventsData(): Promise<{
  events: EventRecord[];
  categories: EventCategory[];
  ok: boolean;
}> {
  const data = await serverGet<{ events: EventRecord[]; categories: EventCategory[] }>("/api/events");
  return { events: data?.events ?? [], categories: data?.categories ?? [], ok: Boolean(data) };
}

export async function fetchEventBySlug(slug: string): Promise<EventRecord | null> {
  const data = await serverGet<{ event: EventRecord }>(`/api/events/${encodeURIComponent(slug)}`);
  return data?.event ?? null;
}

export async function fetchSchedules(): Promise<{ entries: ScheduleEntry[]; ok: boolean }> {
  const data = await serverGet<{ entries: ScheduleEntry[] }>("/api/schedules");
  return { entries: data?.entries ?? [], ok: Boolean(data) };
}

export async function fetchSponsors(): Promise<SponsorRecord[]> {
  const data = await serverGet<{ sponsors: SponsorRecord[] }>("/api/sponsors");
  return data?.sponsors ?? [];
}

export async function fetchGallery(): Promise<GalleryItem[]> {
  const data = await serverGet<{ items: GalleryItem[] }>("/api/gallery");
  return data?.items ?? [];
}

export async function fetchContacts(): Promise<{
  student_coordinators: CoordinatorContact[];
  faculty_coordinators: CoordinatorContact[];
  confirmation_notice: string;
} | null> {
  return serverGet("/api/contacts");
}

export async function fetchFaqs(): Promise<FAQItem[]> {
  const data = await serverGet<{ faqs: FAQItem[] }>("/api/faqs");
  return data?.faqs ?? [];
}

export async function fetchAnnouncements(): Promise<AnnouncementRecord[]> {
  const data = await serverGet<{ announcements: AnnouncementRecord[] }>("/api/announcements");
  return data?.announcements ?? [];
}

export async function fetchResults(): Promise<ResultRecord[]> {
  const data = await serverGet<{ results: ResultRecord[] }>("/api/results");
  return data?.results ?? [];
}
