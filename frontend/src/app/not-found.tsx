import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-mono text-xs font-bold tracking-widest text-brick-red uppercase">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-charcoal">
        Page not found
      </h1>
      <p className="mt-4 text-base text-ink-muted leading-relaxed">
        The module or route you requested does not exist on the MEGALEIO 2027 website.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="primary">
          Back to Home
        </ButtonLink>
        <ButtonLink href="/events" variant="secondary">
          Explore Events
        </ButtonLink>
      </div>
    </div>
  );
}
