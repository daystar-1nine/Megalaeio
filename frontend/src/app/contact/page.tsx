import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { fetchContacts } from "@/lib/server-api";
import { formatPhoneLink } from "@/lib/format";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Venue",
  description: `Coordinator contacts and venue information for ${EVENT_INFO.name} at ${EVENT_INFO.institution}.`,
};

export default async function ContactPage() {
  const data = await fetchContacts();
  const students = data?.student_coordinators ?? [];
  const faculty = data?.faculty_coordinators ?? [];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1.5">
          {EVENT_INFO.institution}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Contact &amp; Venue
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Reach out to the event coordinators listed on the supplied poster for general inquiries.
        </p>
      </div>
      <BlueprintReveal />

      <NoticeBanner variant="warning" title="Confirmation pending">
        {data?.confirmation_notice ||
          "Coordinator contacts shown from the supplied event poster require institutional confirmation before public production launch. Official email address and exact venue directions are to be announced."}
      </NoticeBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          <section aria-labelledby="student-coord-heading">
            <h2 id="student-coord-heading" className="font-display text-2xl font-bold text-charcoal mb-4">
              Student Coordinators
            </h2>
            {students.length === 0 ? (
              <p className="text-sm text-ink-muted">Coordinator directory is currently unavailable.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {students.map((c) => (
                  <div key={c.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-5">
                    <p className="font-display text-lg font-bold text-charcoal">{c.full_name}</p>
                    <p className="text-xs text-ink-subtle mt-0.5">Student Coordinator</p>
                    <a
                      href={formatPhoneLink(c.phone)}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-electric-blue hover:underline"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {c.phone}
                    </a>
                    {!c.is_confirmed && (
                      <p className="mt-2 text-[11px] text-warning font-medium">
                        Pending confirmation
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="faculty-coord-heading">
            <h2 id="faculty-coord-heading" className="font-display text-2xl font-bold text-charcoal mb-4">
              Faculty Coordinators
            </h2>
            {faculty.length === 0 ? (
              <p className="text-sm text-ink-muted">Faculty directory is currently unavailable.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {faculty.map((c) => (
                  <div key={c.id} className="bg-surface border-2 border-charcoal rounded-[4px] p-5">
                    <p className="font-display text-lg font-bold text-charcoal">{c.full_name}</p>
                    <p className="text-xs text-ink-subtle mt-0.5">Faculty Coordinator</p>
                    <a
                      href={formatPhoneLink(c.phone)}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-electric-blue hover:underline"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {c.phone}
                    </a>
                    {!c.is_confirmed && (
                      <p className="mt-2 text-[11px] text-warning font-medium">
                        Pending confirmation
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 space-y-3">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-brick-red shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-xl font-bold text-charcoal">Event Venue</h2>
                <p className="text-sm font-semibold text-charcoal mt-1">
                  {EVENT_INFO.institution}
                </p>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                  Exact campus entry instructions, building allocations, and individual competition
                  venues are to be announced once finalized.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-off-white border-2 border-dashed border-border rounded-[4px] p-6 space-y-2 text-sm text-ink-muted">
            <p className="font-semibold text-charcoal">Official email &amp; social channels</p>
            <p>
              No institutional email address or social media links are displayed yet. They will be
              added once officially approved by {EVENT_INFO.institution}.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
