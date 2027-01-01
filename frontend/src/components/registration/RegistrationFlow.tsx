"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { EventRecord, RegistrationRecord } from "@/lib/types";
import { formatMoneyMinor, formatRegistrationStatusLabel, formatTeamPolicy } from "@/lib/format";
import { registrationSchema, type RegistrationFormValues } from "@/lib/validation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MOTION_DURATION, MOTION_EASE } from "@/components/motion/tokens";

const STEPS = [
  { id: 1, label: "Select Event" },
  { id: 2, label: "Participant & Team" },
  { id: 3, label: "Review & Submit" },
] as const;

export function RegistrationFlow({ initialEvents }: { initialEvents: EventRecord[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const reduced = useReducedMotion();

  const preselectedSlug = params.get("event") || "";
  const preselectedEvent = useMemo(
    () => initialEvents.find((e) => e.slug === preselectedSlug),
    [initialEvents, preselectedSlug]
  );

  const [step, setStep] = useState<number>(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);
  const idemKeyRef = useRef<string | null>(null);

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    mode: "onBlur",
    defaultValues: {
      event_id: preselectedEvent?.id || "",
      participant_name: "",
      participant_email: "",
      participant_phone: "",
      college: "",
      academic_year: "",
      branch: "",
      team_name: "",
      team_members: [],
      notes: "",
    },
  });

  const {
    register,
    control,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({ control, name: "team_members" });

  // Prefill from authenticated user without overwriting user-entered values
  useEffect(() => {
    if (!user) return;
    const cur = form.getValues();
    if (!cur.participant_name) setValue("participant_name", user.full_name);
    if (!cur.participant_email) setValue("participant_email", user.email);
    if (!cur.participant_phone && user.phone) setValue("participant_phone", user.phone);
    if (!cur.college && user.college) setValue("college", user.college);
    if (!cur.academic_year && user.academic_year) setValue("academic_year", user.academic_year);
    if (!cur.branch && user.branch) setValue("branch", user.branch);
  }, [user, form, setValue]);

  const selectedEventId = watch("event_id");
  const selectedEvent = useMemo(
    () => initialEvents.find((e) => e.id === selectedEventId) || null,
    [initialEvents, selectedEventId]
  );

  const eventOpen = selectedEvent?.registration_status === "open";
  const allowTeam =
    selectedEvent?.participation_mode === "team" || selectedEvent?.participation_mode === "either";
  const requireTeam = selectedEvent?.participation_mode === "team";

  const focusError = (msg: string) => {
    setServerError(msg);
    requestAnimationFrame(() => errorBannerRef.current?.focus());
  };

  const handleNextFromStep1 = () => {
    setServerError(null);
    if (!selectedEvent) {
      focusError("Please select a competition to continue.");
      return;
    }
    if (!eventOpen) {
      focusError(
        `Registration for ${selectedEvent.name} is not currently open (${formatRegistrationStatusLabel(selectedEvent.registration_status)}).`
      );
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = async () => {
    setServerError(null);
    const valid = await trigger([
      "participant_name",
      "participant_email",
      "participant_phone",
      "college",
      "academic_year",
      "branch",
      "team_name",
      "team_members",
    ]);
    if (!valid) {
      focusError("Please correct the highlighted fields before reviewing your registration.");
      return;
    }
    if (requireTeam) {
      const tName = (form.getValues("team_name") || "").trim();
      const totalSize = 1 + (form.getValues("team_members")?.length || 0);
      if (!tName) {
        focusError("A team name is required for this team competition.");
        return;
      }
      if (selectedEvent?.min_team_size && totalSize < selectedEvent.min_team_size) {
        focusError(
          `This event requires at least ${selectedEvent.min_team_size} participants including the captain.`
        );
        return;
      }
      if (selectedEvent?.max_team_size && totalSize > selectedEvent.max_team_size) {
        focusError(
          `This event permits at most ${selectedEvent.max_team_size} participants including the captain.`
        );
        return;
      }
    }
    setStep(3);
  };

  const onSubmit = async (values: RegistrationFormValues) => {
    setServerError(null);
    if (!user) {
      focusError("Please sign in to submit your registration. Your form entries have been preserved.");
      return;
    }
    if (!selectedEvent || !eventOpen) {
      focusError("The selected event is not currently open for registration.");
      return;
    }

    setSubmitting(true);
    if (!idemKeyRef.current) {
      idemKeyRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `mgl-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    try {
      const payload = {
        ...values,
        team_name: allowTeam && values.team_name?.trim() ? values.team_name.trim() : undefined,
        team_members: allowTeam ? values.team_members : [],
        notes: values.notes?.trim() || undefined,
      };
      const data = await apiFetch<{
        registration: RegistrationRecord;
      }>("/api/registrations", {
        method: "POST",
        body: payload,
        headers: { "Idempotency-Key": idemKeyRef.current },
      });
      idemKeyRef.current = null;
      router.push(`/register/confirmation/${encodeURIComponent(data.registration.reference_code)}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status >= 400 && err.status < 500) {
        // Allow fresh attempt if client corrects validation error
        idemKeyRef.current = null;
      }
      focusError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openCount = initialEvents.filter((e) => e.registration_status === "open").length;
  const values = watch();

  return (
    <div className="space-y-8">
      {/* Progress indicator */}
      <div className="bg-surface border-2 border-charcoal rounded-[4px] p-4 sm:p-5">
        <ol className="grid grid-cols-3 gap-2 mb-3">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <li key={s.id} className="text-center sm:text-left">
                <span
                  className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold ${
                    active ? "text-electric-blue" : done ? "text-success-green" : "text-ink-subtle"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-[3px] border-2 text-xs font-bold ${
                      active
                        ? "bg-electric-blue text-white border-electric-blue"
                        : done
                          ? "bg-success-green text-white border-success-green"
                          : "bg-off-white text-ink-muted border-border"
                    }`}
                  >
                    {s.id}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <div className="h-2 w-full bg-surface-muted rounded-[2px] overflow-hidden">
          <motion.div
            className="h-full bg-electric-blue origin-left"
            initial={false}
            animate={{ scaleX: step / 3 }}
            transition={{ duration: reduced ? 0 : MOTION_DURATION.step, ease: MOTION_EASE }}
          />
        </div>
      </div>

      {/* Authentication prompt */}
      {!authLoading && !user && (
        <NoticeBanner variant="info" title="Sign in required to submit">
          You can browse events and review requirements below. To persist a registration and receive
          a reference code, please{" "}
          <Link
            href={`/login?next=${encodeURIComponent(preselectedSlug ? `/register?event=${preselectedSlug}` : "/register")}`}
            className="font-semibold text-electric-blue underline"
          >
            sign in
          </Link>{" "}
          or{" "}
          <Link
            href={`/signup?next=${encodeURIComponent(preselectedSlug ? `/register?event=${preselectedSlug}` : "/register")}`}
            className="font-semibold text-electric-blue underline"
          >
            create a participant account
          </Link>
          .
        </NoticeBanner>
      )}

      {/* Server / Summary error with focus target */}
      {serverError && (
        <div ref={errorBannerRef} tabIndex={-1} className="outline-none">
          <NoticeBanner variant="error" title="Action required">
            {serverError}
          </NoticeBanner>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* STEP 1: SELECT EVENT */}
        {step === 1 && (
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-charcoal">
                1. Choose a competition
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {openCount === 0
                  ? "Registration windows have not opened yet. Details are to be announced once approved by organizers."
                  : `${openCount} competition${openCount === 1 ? " is" : "s are"} currently accepting registrations.`}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {initialEvents.map((ev) => {
                const selected = ev.id === selectedEventId;
                const isOpen = ev.registration_status === "open";
                return (
                  <label
                    key={ev.id}
                    className={`flex flex-col gap-2 p-4 border-2 rounded-[4px] cursor-pointer transition-colors ${
                      selected
                        ? "border-electric-blue bg-info-bg"
                        : isOpen
                          ? "border-charcoal bg-surface hover:bg-off-white"
                          : "border-border bg-off-white/70 opacity-85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          value={ev.id}
                          {...register("event_id")}
                          onChange={() => {
                            setValue("event_id", ev.id);
                            setServerError(null);
                          }}
                          className="h-4 w-4 accent-electric-blue"
                        />
                        <span className="font-display text-lg font-bold text-charcoal leading-tight">
                          {ev.name}
                        </span>
                      </div>
                      <StatusBadge
                        status={ev.registration_status}
                        label={formatRegistrationStatusLabel(ev.registration_status)}
                      />
                    </div>
                    <div className="pl-6 text-xs text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
                      <span>{formatTeamPolicy(ev.participation_mode, ev.min_team_size, ev.max_team_size)}</span>
                      <span>Fee: {formatMoneyMinor(ev.registration_fee_minor, ev.currency)}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            {selectedEvent && (
              <div className="border-t border-border pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm text-ink-muted">
                  Selected: <strong className="text-charcoal">{selectedEvent.name}</strong> ·{" "}
                  <Link href={`/events/${selectedEvent.slug}`} className="text-electric-blue hover:underline font-medium">
                    Review event requirements
                  </Link>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleNextFromStep1}
                  disabled={!eventOpen}
                >
                  Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}

            {openCount === 0 && (
              <div className="pt-2">
                <ButtonLink href="/events" variant="secondary">
                  Browse Competition Details
                </ButtonLink>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: PARTICIPANT & TEAM DETAILS */}
        {step === 2 && selectedEvent && (
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-6">
            <div className="border-b border-border pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-charcoal">
                  2. Participant Details
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">
                  Registering for <strong>{selectedEvent.name}</strong> ({formatTeamPolicy(selectedEvent.participation_mode, selectedEvent.min_team_size, selectedEvent.max_team_size)})
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                Change event
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Full name {requireTeam ? "(Captain)" : ""} <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  {...register("participant_name")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.participant_name?.message} />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Email address <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  {...register("participant_email")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.participant_email?.message} />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Phone number <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  {...register("participant_phone")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.participant_phone?.message} />
              </div>

              <div>
                <label htmlFor="reg-college" className="block text-sm font-semibold text-charcoal mb-1.5">
                  College <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-college"
                  type="text"
                  {...register("college")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.college?.message} />
              </div>

              <div>
                <label htmlFor="reg-year" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Academic year <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-year"
                  type="text"
                  placeholder="e.g., FE, SE, TE, BE"
                  {...register("academic_year")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.academic_year?.message} />
              </div>

              <div>
                <label htmlFor="reg-branch" className="block text-sm font-semibold text-charcoal mb-1.5">
                  Branch <span className="text-danger">*</span>
                </label>
                <input
                  id="reg-branch"
                  type="text"
                  {...register("branch")}
                  className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                />
                <FieldError message={errors.branch?.message} />
              </div>
            </div>

            {allowTeam && (
              <div className="pt-5 border-t-2 border-border space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-charcoal">
                    Team Information {requireTeam ? "(Required)" : "(Optional)"}
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    You count as the team captain. Add additional unique team members below.
                  </p>
                </div>

                <div className="max-w-md">
                  <label htmlFor="reg-team-name" className="block text-sm font-semibold text-charcoal mb-1.5">
                    Team name {requireTeam && <span className="text-danger">*</span>}
                  </label>
                  <input
                    id="reg-team-name"
                    type="text"
                    {...register("team_name")}
                    className="w-full h-11 px-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                  />
                  <FieldError message={errors.team_name?.message} />
                </div>

                <div className="space-y-4">
                  {fields.map((field, idx) => (
                    <div key={field.id} className="border-2 border-border bg-off-white p-4 rounded-[4px] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-charcoal">
                          Team Member {idx + 2}
                        </span>
                        <button
                          type="button"
                          onClick={() => remove(idx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">Full name *</label>
                          <input
                            type="text"
                            {...register(`team_members.${idx}.full_name`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.full_name?.message} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">Email *</label>
                          <input
                            type="email"
                            {...register(`team_members.${idx}.email`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.email?.message} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">Phone *</label>
                          <input
                            type="tel"
                            {...register(`team_members.${idx}.phone`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.phone?.message} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">College *</label>
                          <input
                            type="text"
                            {...register(`team_members.${idx}.college`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.college?.message} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">Year *</label>
                          <input
                            type="text"
                            {...register(`team_members.${idx}.academic_year`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.academic_year?.message} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink-muted mb-1">Branch *</label>
                          <input
                            type="text"
                            {...register(`team_members.${idx}.branch`)}
                            className="w-full h-10 px-3 text-sm bg-surface border border-border rounded-[3px]"
                          />
                          <FieldError message={errors.team_members?.[idx]?.branch?.message} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {(!selectedEvent.max_team_size || 1 + fields.length < selectedEvent.max_team_size) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      append({
                        full_name: "",
                        email: "",
                        phone: "",
                        college: form.getValues("college") || "",
                        academic_year: "",
                        branch: "",
                      })
                    }
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" /> Add team member
                  </Button>
                )}
              </div>
            )}

            <div>
              <label htmlFor="reg-notes" className="block text-sm font-semibold text-charcoal mb-1.5">
                Optional notes
              </label>
              <textarea
                id="reg-notes"
                rows={2}
                {...register("notes")}
                className="w-full p-3 text-sm bg-off-white border-2 border-border focus:border-electric-blue rounded-[4px]"
                placeholder="Any relevant logistics question for the event coordinator"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
              </Button>
              <Button variant="primary" size="lg" onClick={() => void handleNextFromStep2()}>
                Review Registration <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW & SUBMIT */}
        {step === 3 && selectedEvent && (
          <div className="bg-surface border-2 border-charcoal rounded-[4px] p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-charcoal">
                3. Review &amp; Submit
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Verify your details below. Registration is confirmed only after the backend saves your
                record and returns a unique reference code.
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-off-white border border-border rounded-[4px] p-5 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Event</dt>
                <dd className="font-bold text-charcoal mt-0.5">{selectedEvent.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Configured Fee</dt>
                <dd className="font-bold text-charcoal mt-0.5">
                  {formatMoneyMinor(selectedEvent.registration_fee_minor, selectedEvent.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Participant / Captain</dt>
                <dd className="font-medium text-charcoal mt-0.5">
                  {values.participant_name} · {values.participant_email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Phone</dt>
                <dd className="font-medium text-charcoal mt-0.5">{values.participant_phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">College</dt>
                <dd className="font-medium text-charcoal mt-0.5">{values.college}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Academic Details</dt>
                <dd className="font-medium text-charcoal mt-0.5">
                  {values.academic_year} · {values.branch}
                </dd>
              </div>
              {values.team_name && (
                <div className="sm:col-span-2 pt-3 border-t border-border">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Team ({1 + (values.team_members?.length || 0)} members)
                  </dt>
                  <dd className="font-semibold text-charcoal mt-0.5">{values.team_name}</dd>
                  {values.team_members.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                      {values.team_members.map((m, i) => (
                        <li key={i}>
                          {m.full_name} ({m.email}) — {m.academic_year}, {m.branch}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
              <Button variant="secondary" onClick={() => setStep(2)} disabled={submitting}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Edit details
              </Button>
              <Button type="submit" variant="primary" size="lg" disabled={submitting || !user}>
                {submitting ? "Submitting..." : "Submit Registration"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
