import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { fetchFaqs } from "@/lib/server-api";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Frequently asked questions about ${EVENT_INFO.name}.`,
};

export default async function FaqPage() {
  const faqs = await fetchFaqs();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-brick-red mb-1.5">
          Participant Help
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Answers reflect confirmed information about {EVENT_INFO.name}. Unconfirmed logistics are
          clearly marked as to be announced.
        </p>
      </div>
      <BlueprintReveal className="mb-8" />

      {faqs.length === 0 ? (
        <p className="text-sm text-ink-muted">
          FAQ entries are temporarily unavailable. Please try again shortly.
        </p>
      ) : (
        <div className="divide-y-2 divide-charcoal border-2 border-charcoal bg-surface rounded-[4px]">
          {faqs.map((item) => (
            <details key={item.id} className="group p-5 sm:p-6">
              <summary className="flex items-center justify-between gap-4 font-display text-lg font-bold text-charcoal cursor-pointer list-none">
                <span>{item.question}</span>
                <ChevronDown
                  className="h-5 w-5 text-electric-blue shrink-0 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed pr-8">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
