import React from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "secondary" | "dark" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-sunny-yellow text-charcoal border-charcoal hover:bg-sunny-yellow-hover shadow-[3px_3px_0_0_#151922] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[2px_2px_0_0_#151922]",
  secondary:
    "bg-surface text-charcoal border-charcoal hover:bg-surface-muted",
  dark:
    "bg-charcoal text-off-white border-charcoal hover:bg-charcoal-soft",
  ghost:
    "bg-transparent text-charcoal border-transparent hover:bg-surface-muted",
  danger:
    "bg-brick-red text-white border-brick-red-dark hover:bg-brick-red-dark",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3.5 py-2 text-xs font-semibold min-h-[36px]",
  md: "px-5 py-2.5 text-sm font-semibold min-h-[44px]",
  lg: "px-7 py-3.5 text-base font-semibold min-h-[50px]",
};

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  disabled,
  children,
  ...rest
}: BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[4px] border-2 transition-[transform,background-color,box-shadow,color] duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: BaseProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-[4px] border-2 transition-[transform,background-color,box-shadow,color] duration-150 whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}
