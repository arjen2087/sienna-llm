"use client";

import { useState, useTransition } from "react";
import { updateProfile, updateWorkspace } from "./actions";
import {
  User,
  Building2,
  Globe,
  Bell,
  MessageSquare,
  Mail,
  Check,
  Loader2,
  Save,
  AlertCircle,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Profile = {
  id: string;
  full_name: string | null;
  agency_name: string | null;
  timezone: string | null;
  alerts_email: boolean | null;
  alerts_slack: boolean | null;
  updated_at: string | null;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function Field({
  id,
  label,
  icon: Icon,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  icon: React.ElementType;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="flex items-center gap-1.5 text-sm font-medium text-[#1C1615]"
      >
        <Icon className="h-3.5 w-3.5 text-[#8A7E73]" />
        {label}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-[#C34F4F]">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs text-[#8A7E73]">{hint}</p>
      )}
    </div>
  );
}

function Toggle({
  name,
  defaultChecked,
  label,
  description,
  icon: Icon,
}: {
  name: string;
  defaultChecked: boolean;
  label: string;
  description: string;
  icon: React.ElementType;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-[#E5E0D8] bg-white px-5 py-4 transition-colors hover:bg-[#FDFBF7]">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2EB]">
          <Icon className="h-4 w-4 text-[#8A7E73]" />
        </div>
        <div>
          <p className="text-sm font-medium text-[#1C1615]">{label}</p>
          <p className="text-xs text-[#8A7E73]">{description}</p>
        </div>
      </div>
      <div className="relative flex-shrink-0">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="sr-only"
        />
        <div
          onClick={() => setChecked(!checked)}
          className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors duration-200 ${
            checked ? "bg-[#C36B4F]" : "bg-[#E5E0D8]"
          }`}
        >
          <div
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
              checked ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </div>
      </div>
    </label>
  );
}

function SaveBar({
  isPending,
  saved,
  error,
  updatedAt,
}: {
  isPending: boolean;
  saved: boolean;
  error: string | null;
  updatedAt?: string | null;
}) {
  return (
    <div className="flex items-center justify-between rounded-b-lg border-t border-[#E5E0D8] bg-[#FDFBF7] px-5 py-4">
      <div className="min-h-[1.25rem]">
        {error && (
          <p className="flex items-center gap-1.5 text-sm text-[#C34F4F]">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}
        {saved && !error && (
          <p className="flex items-center gap-1.5 text-sm text-[#7A8B7B]">
            <Check className="h-4 w-4" />
            Saved successfully
          </p>
        )}
        {!error && !saved && updatedAt && (
          <p className="text-xs text-[#8A7E73]">
            Last updated{" "}
            {new Date(updatedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="flex items-center gap-2 rounded-lg bg-[#C36B4F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D] disabled:opacity-70"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Save Changes
          </>
        )}
      </button>
    </div>
  );
}

// ─── Section A: Personal Profile ──────────────────────────────────────────────

function PersonalProfileForm({
  profile,
  email,
}: {
  profile: Profile | null;
  email: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ fullName?: string }>({});

  // Client-side validation
  function validate(formData: FormData): boolean {
    const errors: typeof fieldErrors = {};
    const name = (formData.get("full_name") as string)?.trim();
    if (!name || name.length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setSaved(false);
    setError(null);

    if (!validate(formData)) return;

    startTransition(async () => {
      const result = await updateProfile(formData);
      if ("error" in result && result.error) {
        setError(result.error);
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    });
  }

  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : email.slice(0, 2).toUpperCase();

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="rounded-lg border border-[#E5E0D8] bg-white">
        {/* Header */}
        <div className="border-b border-[#E5E0D8] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#1C1615]">Personal Profile</h2>
          <p className="mt-0.5 text-xs text-[#8A7E73]">
            Your name and notification preferences.
          </p>
        </div>

        <div className="space-y-5 p-5">
          {/* Avatar Row */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#C36B4F] to-[#A8573D] text-lg font-semibold text-white shadow-sm">
              {initials}
            </div>
            <div>
              <p className="text-sm font-medium text-[#1C1615]">
                {profile?.full_name ?? "—"}
              </p>
              <p className="text-xs text-[#8A7E73]">{email}</p>
            </div>
          </div>

          {/* Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="full-name"
              label="Full Name"
              icon={User}
              error={fieldErrors.fullName}
            >
              <input
                id="full-name"
                name="full_name"
                type="text"
                defaultValue={profile?.full_name ?? ""}
                placeholder="Your full name"
                required
                minLength={2}
                className={`w-full rounded-lg border bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none transition-all focus:ring-1 ${
                  fieldErrors.fullName
                    ? "border-[#C34F4F] focus:border-[#C34F4F] focus:ring-[#C34F4F]"
                    : "border-[#E5E0D8] focus:border-[#C36B4F] focus:ring-[#C36B4F]"
                }`}
              />
            </Field>

            <Field
              id="email-display"
              label="Email Address"
              icon={Mail}
              hint="Email cannot be changed here."
            >
              <input
                id="email-display"
                type="email"
                value={email}
                disabled
                className="w-full cursor-not-allowed rounded-lg border border-[#E5E0D8] bg-[#F5F2EB] px-3 py-2.5 text-sm text-[#8A7E73] outline-none"
              />
            </Field>

            <Field
              id="timezone"
              label="Timezone"
              icon={Globe}
              hint="Used for alert scheduling."
            >
              <select
                id="timezone"
                name="timezone"
                defaultValue={profile?.timezone ?? "UTC"}
                className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] outline-none transition-all focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </Field>
          </div>

          {/* Notification Toggles */}
          <div>
            <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#8A7E73]">
              Alert Channels
            </p>
            <div className="space-y-2.5">
              <Toggle
                name="alerts_email"
                defaultChecked={profile?.alerts_email ?? true}
                label="Email Alerts"
                description="Receive Watchdog and budget alerts via email"
                icon={Mail}
              />
              <Toggle
                name="alerts_slack"
                defaultChecked={profile?.alerts_slack ?? false}
                label="Slack Notifications"
                description="Push alerts to your team's Slack workspace"
                icon={MessageSquare}
              />
            </div>
          </div>
        </div>

        <SaveBar
          isPending={isPending}
          saved={saved}
          error={error}
          updatedAt={profile?.updated_at}
        />
      </div>
    </form>
  );
}

// ─── Section B: Workspace Settings ───────────────────────────────────────────

function WorkspaceSettingsForm({ profile }: { profile: Profile | null }) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ agencyName?: string }>({});

  function validate(formData: FormData): boolean {
    const errors: typeof fieldErrors = {};
    const name = (formData.get("agency_name") as string)?.trim();
    if (!name || name.length < 2) {
      errors.agencyName = "Agency name must be at least 2 characters.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setSaved(false);
    setError(null);

    if (!validate(formData)) return;

    startTransition(async () => {
      const result = await updateWorkspace(formData);
      if ("error" in result && result.error) {
        setError(result.error);
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="rounded-lg border border-[#E5E0D8] bg-white">
        {/* Header */}
        <div className="border-b border-[#E5E0D8] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#1C1615]">Workspace Settings</h2>
          <p className="mt-0.5 text-xs text-[#8A7E73]">
            Configure your agency or company workspace details.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <Field
            id="agency-name"
            label="Agency / Company Name"
            icon={Building2}
            hint="Displayed across your dashboard and client-facing exports."
            error={fieldErrors.agencyName}
          >
            <input
              id="agency-name"
              name="agency_name"
              type="text"
              defaultValue={profile?.agency_name ?? ""}
              placeholder="e.g. Apex Digital Agency"
              required
              minLength={2}
              className={`w-full rounded-lg border bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none transition-all focus:ring-1 ${
                fieldErrors.agencyName
                  ? "border-[#C34F4F] focus:border-[#C34F4F] focus:ring-[#C34F4F]"
                  : "border-[#E5E0D8] focus:border-[#C36B4F] focus:ring-[#C36B4F]"
              }`}
            />
          </Field>

          {/* Info pill */}
          <div className="flex items-start gap-2.5 rounded-lg bg-[#FFF9F0] px-4 py-3">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#C36B4F]" />
            <p className="text-xs text-[#8A7E73]">
              Your agency name appears on exported billing reports and is used to
              identify your workspace within Sienna.
            </p>
          </div>
        </div>

        <SaveBar
          isPending={isPending}
          saved={saved}
          error={error}
          updatedAt={profile?.updated_at}
        />
      </div>
    </form>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export default function SettingsClient({
  profile,
  email,
}: {
  profile: Profile | null;
  email: string;
}) {
  return (
    <div className="space-y-6">
      <PersonalProfileForm profile={profile} email={email} />
      <WorkspaceSettingsForm profile={profile} />
    </div>
  );
}
