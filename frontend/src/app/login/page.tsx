"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/lib/auth";
import { loginSchema, type LoginFormValues } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { EVENT_INFO } from "@/lib/config";

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = safeNextPath(params.get("next"));
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setServerError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="bg-surface border-2 border-charcoal rounded-[4px] shadow-[6px_6px_0_0_#151922] overflow-hidden">
        <div className="h-2 bg-electric-blue" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-brick-red">
              {EVENT_INFO.name}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-charcoal">
              Sign in
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Access your registrations, personal schedule, and authorized workspace.
            </p>
          </div>

          {serverError && <NoticeBanner variant="error">{serverError}</NoticeBanner>}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-charcoal mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-err" : undefined}
                {...register("email")}
                className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
              <FieldError id="login-email-err" message={errors.email?.message} />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-charcoal mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "login-password-err" : undefined}
                {...register("password")}
                className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
              <FieldError id="login-password-err" message={errors.password?.message} />
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="text-sm text-ink-muted text-center pt-2 border-t border-border">
            Need a participant account?{" "}
            <Link
              href={`/signup${nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
              className="font-semibold text-electric-blue hover:underline"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-ink-muted">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
