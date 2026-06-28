"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ─── Upsert Budget (create or update by virtual_key_id) ─────────────────────

export async function upsertBudget(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const virtualKeyId = formData.get("virtual_key_id") as string;
  const limitUsd = parseFloat(formData.get("limit_usd") as string);
  const period = formData.get("period") as "monthly" | "weekly";

  if (!virtualKeyId || isNaN(limitUsd) || limitUsd <= 0) {
    return { error: "Valid key and limit amount are required." };
  }

  const { error } = await supabase.from("budgets").upsert(
    {
      virtual_key_id: virtualKeyId,
      user_id: user?.id,
      limit_usd: limitUsd,
      period: period ?? "monthly",
    },
    { onConflict: "virtual_key_id" }
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/budgets");
  return { success: true };
}

// ─── Update Budget Limit (by budget row id) ──────────────────────────────────
// Used by the "Edit Limit" modal in the developer budget table.

export async function updateBudgetLimit(budgetId: string, newLimit: number) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Not authenticated." };
  }

  if (isNaN(newLimit) || newLimit <= 0) {
    return { error: "Limit must be a positive number." };
  }

  const { error } = await supabase
    .from("budgets")
    .update({ limit_usd: newLimit })
    .eq("id", budgetId)
    .eq("user_id", user.id); // RLS-safe: only own budgets

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/budgets");
  return { success: true };
}
