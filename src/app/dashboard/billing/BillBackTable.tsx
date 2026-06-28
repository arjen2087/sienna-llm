"use client";

import { useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Download, Layers } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProjectAggregate = {
  project_tag: string;
  total_calls: number;
  cached_hits: number;
  total_cost_usd: number;
};

type SortKey = keyof Omit<ProjectAggregate, "project_tag">;
type SortDir = "asc" | "desc";

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function BillBackSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
      <div className="border-b border-[#E5E0D8] px-5 py-3.5">
        <div className="h-4 w-40 animate-pulse rounded bg-[#E5E0D8]" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
              {["Project / Client", "Total API Calls", "Cache Hits", "Cache Rate", "Total Cost"].map((h) => (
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
            {Array.from({ length: 4 }).map((_, i) => (
              <tr key={i} className="border-b border-[#E5E0D8] last:border-0">
                {Array.from({ length: 5 }).map((__, j) => (
                  <td key={j} className="px-5 py-4">
                    <div
                      className="h-3.5 animate-pulse rounded bg-[#E5E0D8]"
                      style={{ width: j === 0 ? "120px" : j === 4 ? "60px" : "80px" }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Sort Icon ────────────────────────────────────────────────────────────────

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
  return dir === "asc"
    ? <ArrowUp className="h-3 w-3 text-[#C36B4F]" />
    : <ArrowDown className="h-3 w-3 text-[#C36B4F]" />;
}

// ─── BillBackTable ────────────────────────────────────────────────────────────

export default function BillBackTable({ rows }: { rows: ProjectAggregate[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("total_cost_usd");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // ── Empty State ──
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB]">
          <Layers className="h-7 w-7 text-[#C36B4F]" />
        </div>
        <h3 className="text-base font-semibold text-[#1C1615]">No billing records found</h3>
        <p className="mt-2 max-w-xs text-sm text-[#8A7E73]">
          Once your virtual keys start routing traffic, aggregated spend per project will appear here.
        </p>
      </div>
    );
  }

  // ── Sort toggle ──
  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const sorted = [...rows].sort((a, b) => {
    const mul = sortDir === "asc" ? 1 : -1;
    return (a[sortKey] - b[sortKey]) * mul;
  });

  // ── Grand totals ──
  const grandTotalCalls  = sorted.reduce((s, r) => s + r.total_calls, 0);
  const grandTotalCached = sorted.reduce((s, r) => s + r.cached_hits, 0);
  const grandTotalCost   = sorted.reduce((s, r) => s + r.total_cost_usd, 0);

  // ── CSV Export ──
  function handleExport() {
    const headers = ["Project / Client", "Total API Calls", "Cache Hits", "Cache Rate (%)", "Total Cost (USD)"];
    const csvRows = sorted.map((r) => {
      const cacheRate = r.total_calls > 0
        ? ((r.cached_hits / r.total_calls) * 100).toFixed(1)
        : "0.0";
      return [r.project_tag, r.total_calls, r.cached_hits, cacheRate, r.total_cost_usd.toFixed(4)].join(",");
    });
    const csv = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `sienna-billback-by-project-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns: { label: string; key?: SortKey; rightAlign?: boolean }[] = [
    { label: "Project / Client" },
    { label: "Total API Calls", key: "total_calls" },
    { label: "Cache Hits",      key: "cached_hits" },
    { label: "Cache Rate" },
    { label: "Total Cost",      key: "total_cost_usd", rightAlign: true },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
      {/* ── Table Header Bar ── */}
      <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[#1C1615]">
          Bill-Back by Project
          <span className="ml-2 rounded-full bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
            {rows.length}
          </span>
        </h2>
        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
              {columns.map((col) => (
                <th
                  key={col.label}
                  className={`px-5 py-3 text-xs font-medium uppercase tracking-wider text-[#8A7E73] ${
                    col.rightAlign ? "text-right" : "text-left"
                  }`}
                >
                  {col.key ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key!)}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-[#1C1615]"
                    >
                      {col.label}
                      <SortIcon active={sortKey === col.key} dir={sortDir} />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {sorted.map((row) => {
              const cacheRate = row.total_calls > 0
                ? ((row.cached_hits / row.total_calls) * 100).toFixed(1)
                : "0.0";
              const isHighCache = parseFloat(cacheRate) >= 40;

              return (
                <tr
                  key={row.project_tag}
                  className="border-b border-[#E5E0D8] transition-colors last:border-0 hover:bg-[#F5F2EB]"
                >
                  {/* Project Tag */}
                  <td className="px-5 py-3.5">
                    <span className="rounded-md bg-[#F5F2EB] px-2.5 py-1 text-xs font-semibold text-[#5A4F47]">
                      {row.project_tag}
                    </span>
                  </td>

                  {/* Total API Calls */}
                  <td className="px-5 py-3.5 font-medium tabular-nums text-[#1C1615]">
                    {row.total_calls.toLocaleString()}
                  </td>

                  {/* Cache Hits */}
                  <td className="px-5 py-3.5 tabular-nums text-[#7A8B7B]">
                    {row.cached_hits.toLocaleString()}
                  </td>

                  {/* Cache Rate badge */}
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                        isHighCache
                          ? "bg-[#F0F4F0] text-[#7A8B7B]"
                          : "bg-[#F5F2EB] text-[#8A7E73]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isHighCache ? "bg-[#7A8B7B]" : "bg-[#C36B4F]"
                        }`}
                      />
                      {cacheRate}%
                    </span>
                  </td>

                  {/* Total Cost */}
                  <td className="px-5 py-3.5 text-right">
                    <span className="font-semibold tabular-nums text-[#1C1615]">
                      ${row.total_cost_usd.toFixed(4)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* ── Grand Total Footer ── */}
          <tfoot>
            <tr className="border-t-2 border-[#E5E0D8] bg-[#F5F2EB]">
              <td className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#8A7E73]">
                Grand Total
              </td>
              <td className="px-5 py-3 font-semibold tabular-nums text-[#1C1615]">
                {grandTotalCalls.toLocaleString()}
              </td>
              <td className="px-5 py-3 font-semibold tabular-nums text-[#7A8B7B]">
                {grandTotalCached.toLocaleString()}
              </td>
              <td className="px-5 py-3">
                <span className="text-xs font-medium text-[#8A7E73]">
                  {grandTotalCalls > 0
                    ? ((grandTotalCached / grandTotalCalls) * 100).toFixed(1)
                    : "0.0"}%
                </span>
              </td>
              <td className="px-5 py-3 text-right font-semibold tabular-nums text-[#1C1615]">
                ${grandTotalCost.toFixed(4)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
