/**
 * Authoritative MEGALEIO 2027 constants grounded strictly in the supplied event poster
 * and user brief. Never add unconfirmed fees, venues, emails, social handles, or statistics.
 */
export const EVENT_INFO = {
  name: "MEGALEIO 2027",
  tagline: "Build. Break. Innovate.",
  description: "National Level Intercollegiate Technical Event",
  institution: "St. John College of Engineering and Management, Palghar",
  associatedEvent: "MEGAHACK 7.0",
  tracks: ["Software", "Hardware"] as const,
  datesLabel: "26–27 February 2027",
  startDate: process.env.NEXT_PUBLIC_EVENT_START_DATE || "2027-02-26",
  endDate: process.env.NEXT_PUBLIC_EVENT_END_DATE || "2027-02-27",
  // Empty string / null until officially confirmed by organizers.
  startTime: process.env.NEXT_PUBLIC_EVENT_START_TIME?.trim() || null,
  timezone: process.env.NEXT_PUBLIC_EVENT_TIMEZONE || "Asia/Kolkata",
  prizePoolNotice: "To be announced",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
} as const;

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/sponsors", label: "Sponsors" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const SECONDARY_LINKS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy Notice" },
  { href: "/terms", label: "Terms & Policies" },
] as const;
