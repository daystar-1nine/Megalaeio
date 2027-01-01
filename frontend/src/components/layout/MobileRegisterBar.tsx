"use client";

import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

/**
 * Fixed mobile registration bar shown only on informational public routes.
 * Hidden on desktop, admin, auth, and registration form routes so it never obscures fields.
 */
export function MobileRegisterBar() {
  const pathname = usePathname();
  const hide =
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/dashboard");

  if (hide) return null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-surface/95 backdrop-blur-sm border-t-2 border-charcoal px-4 py-2.5"
      style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-charcoal leading-tight">
            MEGALEIO 2027
          </p>
          <p className="text-[11px] font-medium text-ink-muted truncate">
            26–27 February 2027
          </p>
        </div>
        <ButtonLink href="/register" variant="primary" size="sm" className="shrink-0">
          Register <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </ButtonLink>
      </div>
    </div>
  );
}
