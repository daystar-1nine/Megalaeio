import type { Metadata } from "next";
import Link from "next/link";
import { Handshake } from "lucide-react";
import { fetchSponsors } from "@/lib/server-api";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sponsors",
  description: `Approved sponsors and partners for ${EVENT_INFO.name}.`,
};

export default async function SponsorsPage() {
  const sponsors = await fetchSponsors();

  // Group approved sponsors by tier, hiding empty tiers automatically.
  const grouped = new Map<string, typeof sponsors>();
  for (const sp of sponsors) {
    const tier = sp.tier?.trim() || "Approved Partners";
    const list = grouped.get(tier) || [];
    list.push(sp);
    grouped.set(tier, list);
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          {EVENT_INFO.name}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Sponsors &amp; Partners
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Only confirmed and institution-approved sponsors are displayed on this page.
        </p>
      </div>
      <BlueprintReveal className="mb-10" />

      {sponsors.length === 0 ? (
        <div className="border-2 border-charcoal bg-surface p-8 sm:p-10 rounded-[4px] flex flex-col sm:flex-row gap-5 items-start">
          <Handshake className="h-9 w-9 text-electric-blue shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-bold text-charcoal">
              Sponsor list to be announced
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
              Confirmed sponsors and sponsorship tiers have not yet been published. Organizations
              interested in supporting {EVENT_INFO.name} at {EVENT_INFO.institution} may reach out
              via the{" "}
              <Link href="/contact" className="text-electric-blue font-semibold hover:underline">
                Contact page
              </Link>
              .
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {Array.from(grouped.entries()).map(([tier, tierSponsors]) => (
            <section key={tier} aria-label={tier}>
              <h2 className="font-display text-2xl font-bold text-charcoal mb-5 border-b-2 border-border pb-2">
                {tier}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {tierSponsors.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-surface border-2 border-charcoal rounded-[4px] p-6 flex flex-col items-center justify-center text-center min-h-[140px]"
                  >
                    {sp.logo_url && (
                      <img
                        src={sp.logo_url}
                        alt={`${sp.name} logo`}
                        className="max-h-16 w-auto object-contain mb-3"
                      />
                    )}
                    <p className="font-display text-lg font-bold text-charcoal">{sp.name}</p>
                    {sp.website_url && (
                      <a
                        href={sp.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 text-xs font-semibold text-electric-blue hover:underline"
                      >
                        Visit website
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
