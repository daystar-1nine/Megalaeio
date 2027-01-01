"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Megaphone,
  QrCode,
  ScanLine,
  ShieldCheck,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { LoadingState } from "@/components/ui/DataState";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EVENT_INFO } from "@/lib/config";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, perms: ["admin:dashboard", "events:read_assigned", "check_in:read_report"] },
  { href: "/admin/events", label: "Events", icon: Wrench, perms: ["events:manage", "events:read_assigned"] },
  { href: "/admin/registrations", label: "Registrations", icon: ClipboardList, perms: ["registrations:manage", "registrations:read_assigned"] },
  { href: "/admin/teams", label: "Teams", icon: Users, perms: ["teams:manage", "teams:read_assigned"] },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, perms: ["payments:manage"] },
  { href: "/admin/tickets", label: "QR Tickets", icon: QrCode, perms: ["tickets:manage"] },
  { href: "/admin/check-in", label: "Check-in Desk", icon: ScanLine, perms: ["check_in:perform"] },
  { href: "/admin/schedules", label: "Schedules", icon: CalendarClock, perms: ["schedules:manage", "schedules:read"] },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, perms: ["announcements:manage", "announcements:read"] },
  { href: "/admin/results", label: "Results", icon: Trophy, perms: ["results:manage", "results:edit_assigned"] },
  { href: "/admin/audit", label: "Audit Log", icon: ShieldCheck, perms: ["audit:read"] },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading, logout, hasPermission } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-off-white flex items-center justify-center">
        <LoadingState label="Verifying organizer session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-off-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border-2 border-charcoal rounded-[4px] shadow-[6px_6px_0_0_#151922] p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-charcoal">Organizer Console</h1>
          <p className="text-sm text-ink-muted">
            Sign in with an authorized organizer, coordinator, or check-in staff account to continue.
          </p>
          <ButtonLink href={`/login?next=${encodeURIComponent(pathname || "/admin")}`} variant="primary">
            Sign in
          </ButtonLink>
        </div>
      </div>
    );
  }

  const visibleNav = ADMIN_NAV.filter((item) => item.perms.some((p) => hasPermission(p)));

  if (visibleNav.length === 0) {
    return (
      <div className="min-h-screen bg-off-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border-2 border-danger rounded-[4px] p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-charcoal">Access restricted</h1>
          <p className="text-sm text-ink-muted">
            Your account ({user.email}) does not have organizer or staff permissions.
          </p>
          <div className="flex justify-center gap-3">
            <ButtonLink href="/dashboard" variant="secondary" size="sm">
              Participant Dashboard
            </ButtonLink>
            <Button variant="ghost" size="sm" onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-off-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-charcoal text-off-white border-b-2 lg:border-b-0 lg:border-r-2 border-charcoal shrink-0 flex flex-col">
        <div className="p-5 border-b border-off-white/15">
          <Link href="/" className="font-display text-xl font-bold text-white block">
            {EVENT_INFO.name}
          </Link>
          <p className="font-mono text-[10px] uppercase tracking-widest text-sunny-yellow mt-0.5">
            Organizer Console
          </p>
        </div>

        <nav aria-label="Administration navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
          {visibleNav.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-[3px] whitespace-nowrap transition-colors ${
                  active
                    ? "bg-sunny-yellow text-charcoal font-semibold"
                    : "text-off-white/80 hover:bg-charcoal-soft hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-off-white/15 space-y-2 hidden lg:block">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{user.full_name}</p>
            <p className="text-off-white/60 truncate">{user.roles.join(", ")}</p>
          </div>
          <div className="flex gap-2">
            <Link href="/" className="text-xs text-sunny-yellow hover:underline">
              Public site
            </Link>
            <span className="text-off-white/30">·</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="text-xs text-off-white/75 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        <div className="max-w-[1200px] mx-auto">{children}</div>
      </div>
    </div>
  );
}
