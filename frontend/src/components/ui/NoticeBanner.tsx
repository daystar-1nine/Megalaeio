import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

type NoticeVariant = "info" | "warning" | "error" | "success";

const STYLES: Record<NoticeVariant, { wrap: string; icon: React.ReactNode }> = {
  info: {
    wrap: "bg-info-bg border-electric-blue/35 text-ink",
    icon: <Info className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" aria-hidden="true" />,
  },
  warning: {
    wrap: "bg-warning-bg border-warning/40 text-ink",
    icon: <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />,
  },
  error: {
    wrap: "bg-danger-bg border-danger/40 text-ink",
    icon: <AlertCircle className="h-5 w-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />,
  },
  success: {
    wrap: "bg-success-bg border-success-green/40 text-ink",
    icon: <CheckCircle2 className="h-5 w-5 text-success-green shrink-0 mt-0.5" aria-hidden="true" />,
  },
};

export function NoticeBanner({
  variant = "info",
  title,
  children,
  className = "",
  role,
}: {
  variant?: NoticeVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
  role?: "alert" | "status";
}) {
  const s = STYLES[variant];
  return (
    <div
      role={role ?? (variant === "error" ? "alert" : "status")}
      className={`flex gap-3 border-l-4 border rounded-[3px] px-4 py-3.5 text-sm leading-relaxed ${s.wrap} ${className}`}
    >
      {s.icon}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink mb-0.5">{title}</p>}
        <div className="text-ink-muted">{children}</div>
      </div>
    </div>
  );
}
