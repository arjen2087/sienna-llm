"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ─── Update Personal Profile ─────────────────────────────────────────────────
// Section A: full_name, timezone, alerts_email, alerts_slack

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Not authenticated." };
  }

  const fullName = (formData.get("full_name") as string | null)?.trim();
  const timezone = formData.get("timezone") as string;
  const alertsEmail = formData.get("alerts_email") === "on";
  const alertsSlack = formData.get("alerts_slack") === "on";

  if (!fullName || fullName.length < 2) {
    return { error: "Full name must be at least 2 characters." };
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        full_name: fullName,
        timezone: timezone ?? "UTC",
        alerts_email: alertsEmail,
        alerts_slack: alertsSlack,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { success: true };
}

// ─── Update Workspace Settings ───────────────────────────────────────────────
// Section B: agency_name → profiles (no separate agencies table in schema)

export async function updateWorkspace(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Not authenticated." };
  }

  const agencyName = (formData.get("agency_name") as string | null)?.trim();

  if (!agencyName || agencyName.length < 2) {
    return { error: "Agency / workspace name must be at least 2 characters." };
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        agency_name: agencyName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { success: true };
}
