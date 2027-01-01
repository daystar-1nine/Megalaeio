import type { Metadata } from "next";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { EVENT_INFO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms & Registration Policies",
  description: `Policy status for ${EVENT_INFO.name} at ${EVENT_INFO.institution}.`,
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          Institutional Policies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Terms &amp; Registration Policies
        </h1>
      </div>
      <BlueprintReveal />

      <NoticeBanner variant="info" title="Awaiting institutional approval">
        Official participation terms, payment instructions, refund policies, code of conduct, and
        certificate eligibility policies for {EVENT_INFO.name} have not yet been published by{" "}
        {EVENT_INFO.institution}. They will appear here once formally approved.
      </NoticeBanner>

      <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-4 text-sm sm:text-base text-ink-muted leading-relaxed">
        <p>
          In the interim, please note that competition registrations are accepted only when an
          event&apos;s official status is marked <strong>Registration Open</strong>. Submitting a
          registration request stores a unique reference code; any applicable payment requirement,
          disqualification clause, or refund condition will be disclosed before paid registrations
          are enabled.
        </p>
        <p>
          No legal compliance or refund policy terms are fabricated on this page prior to approval
          from {EVENT_INFO.institution}.
        </p>
      </div>
    </div>
  );
}
