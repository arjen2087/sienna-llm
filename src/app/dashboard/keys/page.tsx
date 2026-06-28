import { createClient } from "@/lib/supabase/server";
import KeyVaultClient from "./KeyVaultClient";

export const metadata = {
  title: "Virtual Key Vault — Sienna",
  description: "Manage and rotate your virtual API keys across all projects.",
};

export default async function KeysPage() {
  const supabase = await createClient();

  const { data: keys, error } = await supabase
    .from("virtual_keys")
    .select("id, name, project_tag, key_prefix, revoked_at, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#1C1615]">
            Virtual Key Vault
          </h1>
          <p className="mt-1 text-sm text-[#8A7E73]">
            Generate, inspect, and revoke API keys mapped to your agency
            projects. Keys are stored as one-way hashes — the full secret is
            shown only once.
          </p>
        </div>
      </div>

      {/* ─── Dev-only error banner ─── */}
      {error && process.env.NODE_ENV === "development" && (
        <div className="rounded-lg border border-[#F5C6BC] bg-[#FEF2F0] px-5 py-3">
          <p className="text-xs font-semibold text-[#C34F4F]">
            ⚠ Supabase Error (dev only): {error.message}
          </p>
          <p className="mt-1 text-xs text-[#8A7E73]">
            Check that the `virtual_keys` table exists and RLS allows reads for
            the current session.
          </p>
        </div>
      )}

      {/* ─── Key Table + Generate Button (client interactive) ─── */}
      {/* KeyVaultClient renders the Generate Key button internally
          alongside the table so it can open the modal on click. */}
      <KeyVaultClient keys={keys ?? []} />
    </div>
  );
}
