import { createClient } from "@/lib/supabase/server";
import BudgetsClient from "./BudgetsClient";
import DevBudgetsTable, { type DevBudgetRow } from "./DevBudgetsTable";
import { BarChart3 } from "lucide-react";

export const metadata = {
  title: "Developer Budgets — Sienna",
  description: "Set and monitor AI spend limits per developer and project key.",
};

// ─── Types ────────────────────────────────────────────────────────────────────

type BudgetWithKey = {
  id: string;
  limit_usd: number | null;
  current_spend_usd: number | null;
  period: string | null;
  virtual_key_id: string;
  virtual_keys: {
    id: string;
    name: string;
    project_tag: string;
    key_prefix: string;
    revoked_at: string | null;
  } | null;
};

type BillingRecord = {
  project_tag: string | null;
  total_cost_usd: number | null;
};

// ─── Aggregation: billing_records → spend per project_tag ────────────────────

function spendByTag(records: BillingRecord[]): Record<string, number> {
  return records.reduce<Record<string, number>>((acc, r) => {
    const tag = r.project_tag ?? "__untagged__";
    acc[tag] = (acc[tag] ?? 0) + (r.total_cost_usd ?? 0);
    return acc;
  }, {});
}

// ─── Merge: budgets + billing spend → DevBudgetRow[] ─────────────────────────

function mergeDevBudgets(
  budgets: BudgetWithKey[],
  spendMap: Record<string, number>
): DevBudgetRow[] {
  return budgets.map((b) => {
    const key = b.virtual_keys;
    const tag = key?.project_tag ?? "__untagged__";
    return {
      id:         b.id,
      keyName:    key?.name ?? "Unknown Key",
      projectTag: tag,
      period:     b.period ?? "monthly",
      limitUsd:   b.limit_usd ?? 0,
      spentUsd:   spendMap[tag] ?? 0,
    };
  });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function BudgetsPage() {
  const supabase = await createClient();

  // Parallel fetches — budgets + billing_records
  const [{ data: rawBudgets }, { data: rawBills }, { data: rawKeys }] =
    await Promise.all([
      // Budgets joined with their virtual key info
      supabase
        .from("budgets")
        .select(
          `
          id,
          limit_usd,
          current_spend_usd,
          period,
          virtual_key_id,
          virtual_keys (
            id,
            name,
            project_tag,
            key_prefix,
            revoked_at
          )
        `
        )
        .order("created_at", { ascending: false }),

      // All billing records — needed to compute actual spend per project_tag
      supabase
        .from("billing_records")
        .select("project_tag, total_cost_usd"),

      // Active virtual keys for the "Set Budget" modal dropdown
      supabase
        .from("virtual_keys")
        .select("id, name, project_tag")
        .is("revoked_at", null)
        .order("created_at", { ascending: false }),
    ]);

  const budgets   = (rawBudgets ?? []) as unknown as BudgetWithKey[];
  const bills     = (rawBills   ?? []) as BillingRecord[];
  const virtualKeys = rawKeys ?? [];

  // Compute spend per project_tag and merge into DevBudgetRow[]
  const spendMap  = spendByTag(bills);
  const devRows   = mergeDevBudgets(budgets, spendMap);

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#1C1615]">Developer Budgets</h1>
          <p className="mt-1 text-sm text-[#8A7E73]">
            View actual API spend vs. allocated limits per developer key. Edit
            limits inline — changes take effect immediately.
          </p>
        </div>
      </div>

      {/* ─── Set Budget Button + legacy card view ─── */}
      <BudgetsClient
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        budgets={(budgets ?? []) as unknown as Parameters<typeof BudgetsClient>[0]["budgets"]}
        virtualKeys={virtualKeys}
      />

      {/* ─── Developer Budget Table (new) ─── */}
      {devRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB]">
            <BarChart3 className="h-7 w-7 text-[#C36B4F]" />
          </div>
          <h3 className="text-base font-semibold text-[#1C1615]">
            No budgets configured
          </h3>
          <p className="mt-2 max-w-sm text-sm text-[#8A7E73]">
            Set a monthly or weekly spending limit on any virtual key to prevent
            unexpected overages.
          </p>
        </div>
      ) : (
        <DevBudgetsTable rows={devRows} />
      )}
    </div>
  );
}
