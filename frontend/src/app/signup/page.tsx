"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/lib/auth";
import { signupSchema, type SignupFormValues } from "@/lib/validation";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { EVENT_INFO } from "@/lib/config";

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function SignupFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = safeNextPath(params.get("next"));
  const { signup } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      college: "",
      academic_year: "",
      branch: "",
      phone: "",
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    try {
      await signup({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        college: values.college || undefined,
        academic_year: values.academic_year || undefined,
        branch: values.branch || undefined,
        phone: values.phone || undefined,
      });
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setServerError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
      <div className="bg-surface border-2 border-charcoal rounded-[4px] shadow-[6px_6px_0_0_#151922] overflow-hidden">
        <div className="h-2 bg-brick-red" aria-hidden="true" />
        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-electric-blue">
              {EVENT_INFO.name}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-charcoal">
              Create Participant Account
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Only essential profile details are requested. Your password is stored as a salted
              Argon2 hash.
            </p>
          </div>

          {serverError && <NoticeBanner variant="error">{serverError}</NoticeBanner>}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="su-name" className="block text-sm font-semibold text-charcoal mb-1.5">
                Full name <span className="text-danger">*</span>
              </label>
              <input
                id="su-name"
                type="text"
                autoComplete="name"
                {...register("full_name")}
                className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
              <FieldError message={errors.full_name?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="su-email" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Email address <span className="text-danger">*</span>
                </label>
                <input
                  id="su-email"
                  type="email"
                  autoComplete="email"
                  {...register("email")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
                />
                <FieldError message={errors.email?.message} />
              </div>

              <div>
                <label htmlFor="su-phone" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Phone number
                </label>
                <input
                  id="su-phone"
                  type="tel"
                  autoComplete="tel"
                  {...register("phone")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
                />
                <FieldError message={errors.phone?.message} />
              </div>
            </div>

            <div>
              <label htmlFor="su-password" className="block text-sm font-semibold text-charcoal mb-1.5">
                Password <span className="text-danger">*</span>
              </label>
              <input
                id="su-password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
                className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
              <p className="mt-1 text-xs text-ink-subtle">Minimum 8 characters.</p>
              <FieldError message={errors.password?.message} />
            </div>

            <div>
              <label htmlFor="su-college" className="block text-sm font-semibold text-charcoal mb-1.5">
                College
              </label>
              <input
                id="su-college"
                type="text"
                {...register("college")}
                className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
              />
              <FieldError message={errors.college?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="su-year" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Academic year
                </label>
                <input
                  id="su-year"
                  type="text"
                  placeholder="e.g., SE, TE, BE"
                  {...register("academic_year")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
                />
              </div>
              <div>
                <label htmlFor="su-branch" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Branch / Department
                </label>
                <input
                  id="su-branch"
                  type="text"
                  {...register("branch")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px] text-ink"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <p className="text-sm text-ink-muted text-center pt-2 border-t border-border">
            Already registered an account?{" "}
            <Link
              href={`/login${nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
              className="font-semibold text-electric-blue hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-ink-muted">Loading...</div>}>
      <SignupFormInner />
    </Suspense>
  );
}
