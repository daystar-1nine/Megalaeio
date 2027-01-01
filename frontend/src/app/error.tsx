"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error.message);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-mono text-xs font-bold tracking-widest text-danger uppercase">
        Unexpected Error
      </p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-charcoal">
        We couldn&apos;t load this page
      </h1>
      <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
        Something went wrong while rendering this view. Please try again or return to the homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <ButtonLink href="/" variant="secondary">
          Go Home
        </ButtonLink>
      </div>
    </div>
  );
}
