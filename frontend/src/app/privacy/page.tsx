import type { Metadata } from "next";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { EVENT_INFO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: `How participant data is collected and protected on the ${EVENT_INFO.name} platform.`,
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1.5">
          Data Handling
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Privacy Notice
        </h1>
      </div>
      <BlueprintReveal />

      <NoticeBanner variant="warning" title="Draft pending institutional review">
        This privacy notice reflects the actual technical implementation of the {EVENT_INFO.name}{" "}
        application. Final legal wording, data retention periods, and grievance-officer contact
        details must be reviewed and approved by {EVENT_INFO.institution} before production launch.
      </NoticeBanner>

      <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-6 text-sm sm:text-base text-ink-muted leading-relaxed">
        <section>
          <h2 className="font-display text-xl font-bold text-charcoal mb-2">
            1. Information We Collect
          </h2>
          <p>
            When you create an account or submit a competition registration, the application stores
            only the approved profile and event fields provided by you: full name, email address,
            phone number, college name, academic year, branch, selected event, optional team name
            and team member details, and optional notes. Passwords are stored exclusively as salted
            Argon2 cryptographic hashes.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-charcoal mb-2">
            2. Cookies &amp; Security Controls
          </h2>
          <p>
            Essential first-party cookies are used solely to maintain your authenticated session
            (`HttpOnly` session cookie) and prevent cross-site request forgery (CSRF token). No
            advertising trackers or third-party analytics scripts are installed by default.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-charcoal mb-2">
            3. Payments &amp; QR Entry Passes
          </h2>
          <p>
            No card numbers or banking credentials are stored on this platform. If online payments
            are activated after institutional approval, only transaction references, amounts, and
            verified payment states are recorded. Optional QR entry tokens contain only an opaque
            verification identifier with no embedded email addresses or phone numbers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-charcoal mb-2">
            4. Access, Retention &amp; Deletion
          </h2>
          <p>
            Access to participant records is restricted to authorized {EVENT_INFO.name} organizers
            and event coordinators strictly according to role-based permissions. Data retention
            duration and formal deletion request procedures are awaiting final approval from{" "}
            {EVENT_INFO.institution}.
          </p>
        </section>
      </div>
    </div>
  );
}
