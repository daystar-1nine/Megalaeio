import { AlertCircle, CheckCircle2, Clock, Lock, XCircle } from "lucide-react";

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_MAP: Record<StatusTone, string> = {
  success: "bg-success-bg text-success-green border-success-green/40",
  warning: "bg-warning-bg text-warning border-warning/40",
  danger: "bg-danger-bg text-danger border-danger/40",
  info: "bg-info-bg text-electric-blue border-electric-blue/35",
  neutral: "bg-surface-muted text-ink-muted border-border",
};

function iconFor(status: string) {
  switch (status) {
    case "open":
    case "confirmed":
    case "succeeded":
    case "published":
    case "approved":
    case "active":
    case "used":
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "awaiting_payment":
    case "pending":
    case "tba":
    case "draft":
    case "authorized":
      return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "closed":
    case "full":
      return <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "cancelled":
    case "rejected":
    case "failed":
    case "revoked":
    case "refunded":
      return <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function toneForStatus(status: string): StatusTone {
  if (["open", "confirmed", "succeeded", "published", "approved", "active"].includes(status)) {
    return "success";
  }
  if (["awaiting_payment", "pending", "authorized", "full"].includes(status)) {
    return "warning";
  }
  if (["cancelled", "rejected", "failed", "revoked", "refunded", "closed"].includes(status)) {
    return "danger";
  }
  if (["used"].includes(status)) {
    return "info";
  }
  return "neutral";
}

export function StatusBadge({
  status,
  label,
  tone,
  className = "",
}: {
  status: string;
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  const resolved = tone ?? toneForStatus(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap ${TONE_MAP[resolved]} ${className}`}
    >
      {iconFor(status)}
      <span>{label}</span>
    </span>
  );
}
