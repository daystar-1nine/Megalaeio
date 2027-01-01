"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, User as UserIcon, X } from "lucide-react";
import { EVENT_INFO, NAV_LINKS } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/Button";

function BrandMark() {
  return (
    <span className="inline-flex items-end gap-[3px] shrink-0" aria-hidden="true">
      <span className="block w-3 h-5 bg-brick-red border-[1.5px] border-charcoal rounded-[1px]" />
      <span className="block w-3 h-7 bg-sunny-yellow border-[1.5px] border-charcoal rounded-[1px]" />
      <span className="block w-3 h-4 bg-electric-blue border-[1.5px] border-charcoal rounded-[1px]" />
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [menuState, setMenuState] = useState<{ open: boolean; path: string | null }>({
    open: false,
    path: null,
  });
  const [scrolled, setScrolled] = useState(false);
  const menuOpen = menuState.open && menuState.path === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Separate admin portal has its own dedicated shell; do not show public chrome there
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header
      className={`sticky top-0 z-40 h-[72px] w-full transition-[background-color,border-color] duration-200 border-b ${
        scrolled
          ? "bg-surface/95 backdrop-blur-sm border-charcoal/20"
          : "bg-off-white border-border"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Identity */}
        <Link
          href="/"
          className="flex items-center gap-3 min-w-0 shrink-0 group"
          aria-label="MEGALEIO 2027 Home"
        >
          <BrandMark />
          <div className="leading-none min-w-0">
            <span className="block font-display text-xl font-bold tracking-tight text-charcoal group-hover:text-electric-blue transition-colors">
              {EVENT_INFO.name}
            </span>
            <span className="hidden sm:block text-[10px] font-semibold tracking-wider text-ink-muted uppercase mt-0.5 truncate max-w-[260px]">
              St. John College of Engg. &amp; Mgmt., Palghar
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname?.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative px-3.5 py-2 text-sm font-medium rounded-[3px] transition-colors ${
                  active
                    ? "text-charcoal font-semibold"
                    : "text-ink-muted hover:text-charcoal hover:bg-surface-muted"
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3.5 right-3.5 h-[2.5px] bg-brick-red"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-charcoal hover:bg-surface-muted rounded-[3px] border border-border"
            >
              <UserIcon className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              <span className="max-w-[120px] truncate">{user.full_name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-3 py-2 text-sm font-medium text-ink-muted hover:text-charcoal rounded-[3px]"
            >
              Sign in
            </Link>
          )}
          <ButtonLink href="/register" variant="primary" size="sm">
            Register
          </ButtonLink>
        </div>

        {/* Mobile menu button */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setMenuState((prev) => ({
                open: !(prev.open && prev.path === pathname),
                path: pathname,
              }))
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center h-11 w-11 rounded-[4px] border-2 border-charcoal bg-surface text-charcoal hover:bg-surface-muted cursor-pointer"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden border-b-2 border-charcoal bg-surface px-4 py-4 shadow-lg"
        >
          <p className="text-xs font-medium text-ink-muted mb-3 px-2">
            {EVENT_INFO.institution}
          </p>
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname?.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center px-3 py-3 text-base font-medium rounded-[3px] min-h-[44px] ${
                      active
                        ? "bg-off-white text-charcoal font-semibold border-l-4 border-brick-red"
                        : "text-ink-muted hover:bg-off-white hover:text-charcoal"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 pt-4 border-t border-border flex flex-col gap-2.5">
            <ButtonLink href="/register" variant="primary" size="md" className="w-full">
              Register Now
            </ButtonLink>
            {user ? (
              <ButtonLink href="/dashboard" variant="secondary" size="md" className="w-full">
                Participant Dashboard
              </ButtonLink>
            ) : (
              <ButtonLink href="/login" variant="secondary" size="md" className="w-full">
                Sign in
              </ButtonLink>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
