import { createClient } from "@/lib/supabase/server";
import { Receipt } from "lucide-react";
import ExportButton from "./ExportButton";
import BillBackTable, { type ProjectAggregate } from "./BillBackTable";

export const metadata = {
  title: "Client Bill-Back — Sienna",
  description: "View and export per-project AI spend for client invoicing.",
};

// ─── Types ────────────────────────────────────────────────────────────────────

type BillRow = {
  id: string;
  client_id: string;
  project_tag: string;
  prompt_count: number;
  cached_hits: number;
  total_cost_usd: number;
  period_start: string;
  period_end: string;
};

// ─── Aggregation Utility ──────────────────────────────────────────────────────
// Groups raw billing_records rows by project_tag and sums calls + cost.
// Runs server-side so the client only receives the compact aggregate array.

function aggregateByProject(rows: BillRow[]): ProjectAggregate[] {
  const map = new Map<string, ProjectAggregate>();

  for (const row of rows) {
    const tag = row.project_tag ?? "(untagged)";
    const existing = map.get(tag);
    if (existing) {
      existing.total_calls  += row.prompt_count   ?? 0;
      existing.cached_hits  += row.cached_hits    ?? 0;
      existing.total_cost_usd += row.total_cost_usd ?? 0;
    } else {
      map.set(tag, {
        project_tag:    tag,
        total_calls:    row.prompt_count   ?? 0,
        cached_hits:    row.cached_hits    ?? 0,
        total_cost_usd: row.total_cost_usd ?? 0,
      });
    }
  }

  // Return sorted highest-spend first by default
  return Array.from(map.values()).sort(
    (a, b) => b.total_cost_usd - a.total_cost_usd
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function BillingPage() {
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("billing_records")
    .select(
      "id, client_id, project_tag, prompt_count, cached_hits, total_cost_usd, period_start, period_end"
    )
    .order("period_start", { ascending: false });

  const bills = (rows ?? []) as BillRow[];

  const totalSpend = bills.reduce((sum, r) => sum + (r.total_cost_usd ?? 0), 0);
  const totalPrompts = bills.reduce((sum, r) => sum + (r.prompt_count ?? 0), 0);
  const totalCached = bills.reduce((sum, r) => sum + (r.cached_hits ?? 0), 0);
  const cacheRate =
    totalPrompts > 0 ? ((totalCached / totalPrompts) * 100).toFixed(1) : "0";

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#1C1615]">
            Client Bill-Back
          </h1>
          <p className="mt-1 text-sm text-[#8A7E73]">
            Per-project AI spend breakdown, ready to drop into your client
            invoices. Export as CSV for your billing system.
          </p>
        </div>
        <ExportButton rows={bills} />
      </div>

      {/* ─── Bill-Back by Project (aggregated) ─── */}
      <BillBackTable rows={aggregateByProject(bills)} />

      {bills.length === 0 ? (
        // ─── Empty State ───
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB]">
            <Receipt className="h-7 w-7 text-[#C36B4F]" />
          </div>
          <h3 className="text-base font-semibold text-[#1C1615]">
            No billing records yet
          </h3>
          <p className="mt-2 max-w-sm text-sm text-[#8A7E73]">
            Once your virtual keys start routing traffic, Sienna will
            automatically aggregate spend by project tag here.
          </p>
        </div>
      ) : (
        <>
          {/* ─── Summary KPIs ─── */}
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Total AI Spend",
                value: `$${totalSpend.toFixed(2)}`,
                sub: "This period",
              },
              {
                label: "Total Prompts",
                value: totalPrompts.toLocaleString(),
                sub: `${totalCached.toLocaleString()} cached`,
              },
              {
                label: "Cache Hit Rate",
                value: `${cacheRate}%`,
                sub: "Sienna edge cache",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-[#E5E0D8] bg-white px-5 py-4"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-[#8A7E73]">
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1C1615]">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-[#8A7E73]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* ─── Table ─── */}
          <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
            <div className="border-b border-[#E5E0D8] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#1C1615]">
                Billing Records
                <span className="ml-2 rounded-full bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
                  {bills.length}
                </span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
                    {[
                      "Client ID",
                      "Project Tag",
                      "Period",
                      "Prompt Count",
                      "Cached Hits",
                      "Cache %",
                      "Total Cost",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8A7E73] last:text-right"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bills.map((row) => {
                    const cacheHitPct =
                      row.prompt_count > 0
                        ? ((row.cached_hits / row.prompt_count) * 100).toFixed(
                            1
                          )
                        : "0";
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-[#E5E0D8] transition-colors last:border-0 hover:bg-[#F5F2EB]"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-[#1C1615]">
                          {row.client_id}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="rounded-md bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
                            {row.project_tag}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#8A7E73]">
                          {new Date(row.period_start).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" }
                          )}{" "}
                          –{" "}
                          {new Date(row.period_end).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric", year: "numeric" }
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-[#1C1615]">
                          {row.prompt_count.toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-[#7A8B7B]">
                          {row.cached_hits.toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`text-xs font-medium ${
                              parseFloat(cacheHitPct) >= 40
                                ? "text-[#7A8B7B]"
                                : "text-[#8A7E73]"
                            }`}
                          >
                            {cacheHitPct}%
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-medium text-[#1C1615]">
                          ${row.total_cost_usd.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {/* Totals row */}
                <tfoot>
                  <tr className="border-t border-[#E5E0D8] bg-[#F5F2EB]">
                    <td
                      colSpan={3}
                      className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#8A7E73]"
                    >
                      Total
                    </td>
                    <td className="px-5 py-3 text-sm font-semibold text-[#1C1615]">
                      {totalPrompts.toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-sm font-semibold text-[#7A8B7B]">
                      {totalCached.toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-sm font-semibold text-[#7A8B7B]">
                      {cacheRate}%
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-semibold text-[#1C1615]">
                      ${totalSpend.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
