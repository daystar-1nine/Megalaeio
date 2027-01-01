import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-16 text-ink-muted"
    >
      <Loader2 className="h-7 w-7 animate-spin text-electric-blue" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-2 border-dashed border-border bg-surface p-10 text-center rounded-[4px]">
      <Inbox className="h-8 w-8 mx-auto text-ink-subtle mb-3" aria-hidden="true" />
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md mx-auto text-sm text-ink-muted leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-2 border-danger/35 bg-danger-bg p-8 rounded-[4px] flex flex-col sm:flex-row items-start gap-4"
    >
      <AlertTriangle className="h-6 w-6 text-danger shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm text-ink-muted leading-relaxed">{description}</p>
        {onRetry && (
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
