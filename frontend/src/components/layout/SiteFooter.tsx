"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EVENT_INFO, NAV_LINKS, SECONDARY_LINKS } from "@/lib/config";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="bg-charcoal text-off-white border-t-4 border-sunny-yellow mt-auto">
      {/* Subtle top modular color bar echoing brand architecture */}
      <div className="flex h-1.5 w-full" aria-hidden="true">
        <div className="flex-1 bg-brick-red" />
        <div className="flex-1 bg-sunny-yellow" />
        <div className="flex-1 bg-electric-blue" />
        <div className="flex-[3] bg-charcoal-soft" />
      </div>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 pb-36 lg:pb-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Identity */}
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-bold tracking-tight text-white">
              {EVENT_INFO.name}
            </p>
            <p className="mt-1 font-display text-base font-medium text-sunny-yellow">
              {EVENT_INFO.tagline}
            </p>
            <p className="mt-4 text-sm text-off-white/85 leading-relaxed max-w-sm">
              {EVENT_INFO.description} hosted in association with{" "}
              <strong className="font-semibold text-white">{EVENT_INFO.institution}</strong>.
            </p>
            <p className="mt-3 text-xs text-off-white/70">
              Event dates: {EVENT_INFO.datesLabel} · Timezone: {EVENT_INFO.timezone}
            </p>
          </div>

          {/* Primary Navigation */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-off-white/60 mb-4">
              Explore
            </h2>
            <ul className="space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-off-white/85 hover:text-sunny-yellow transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/register"
                  className="text-sunny-yellow hover:underline font-medium"
                >
                  Registration
                </Link>
              </li>
            </ul>
          </div>

          {/* Information & Policies */}
          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-off-white/60 mb-4">
              Information &amp; Contact
            </h2>
            <ul className="space-y-2.5 text-sm mb-5">
              {SECONDARY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-off-white/85 hover:text-sunny-yellow transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-l-2 border-off-white/25 pl-3 text-xs text-off-white/70 space-y-1">
              <p>Coordinator contacts (from supplied poster) are listed on the Contact page pending institutional confirmation.</p>
              <p>Official email, venue directions, and approved social channels will be published once confirmed.</p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-off-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-off-white/65">
          <p>
            © 2027 {EVENT_INFO.institution}. All event details subject to official confirmation.
          </p>
          <p>Associated title: {EVENT_INFO.associatedEvent} ({EVENT_INFO.tracks.join(" | ")})</p>
        </div>
      </div>
    </footer>
  );
}
