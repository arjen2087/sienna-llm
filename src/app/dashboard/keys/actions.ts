"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { randomBytes, createHash } from "crypto";

// ─── Generate Virtual Key ───────────────────────────────────────────────────

export async function generateKey(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const name = formData.get("name") as string;
  const projectTag = formData.get("project_tag") as string;

  if (!name || !projectTag) {
    return { error: "Name and project tag are required." };
  }

  // Generate a cryptographically secure key: sk-sna_<32 random hex chars>
  const rawSecret = `sk-sna_${randomBytes(16).toString("hex")}`;
  const prefix = rawSecret.slice(0, 14); // "sk-sna_xxxxxxx"
  const keyHash = createHash("sha256").update(rawSecret).digest("hex");

  const { data: inserted, error } = await supabase
    .from("virtual_keys")
    .insert({
      user_id: user?.id,
      name,
      project_tag: projectTag,
      key_prefix: prefix,
      key_hash: keyHash,
    })
    .select("id, name, project_tag, key_prefix, revoked_at, created_at")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/keys");
  revalidatePath("/dashboard"); // keep the overview KPIs fresh

  // Return the full key ONCE (never stored, cannot be recovered) + the new
  // row so the client can prepend it to the table immediately.
  return { success: true, fullKey: rawSecret, newRow: inserted };
}

// ─── Revoke Virtual Key ─────────────────────────────────────────────────────

export async function revokeKey(id: string) {
  const supabase = await createClient();

  // Verify the key belongs to the current user before revoking
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const { error } = await supabase
    .from("virtual_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id); // RLS-safe: only revoke own keys

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/keys");
  revalidatePath("/dashboard"); // overview active-key count stays accurate
  return { success: true };
}
