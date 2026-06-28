import { createClient } from "@/lib/supabase/server";
import SettingsClient, { type Profile } from "./SettingsClient";

export const metadata = {
  title: "Settings — Sienna",
  description: "Manage your profile and agency preferences.",
};

export default async function SettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch the profile row — may not exist yet for brand-new users.
  // Columns sourced from the confirmed profiles schema.
  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select(
          "id, full_name, agency_name, timezone, alerts_email, alerts_slack, updated_at"
        )
        .eq("id", user.id)
        .single()
    : { data: null };

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Header ─── */}
      <div>
        <h1 className="text-xl font-semibold text-[#1C1615]">Settings</h1>
        <p className="mt-1 text-sm text-[#8A7E73]">
          Manage your personal profile, workspace details, and notification
          preferences. Each section saves independently.
        </p>
      </div>

      <SettingsClient
        profile={profile as Profile | null}
        email={user?.email ?? ""}
      />
    </div>
  );
}
