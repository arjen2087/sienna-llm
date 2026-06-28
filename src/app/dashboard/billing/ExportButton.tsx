"use client";

import { Download } from "lucide-react";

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

export default function ExportButton({ rows }: { rows: BillRow[] }) {
  function handleExport() {
    const headers = [
      "Client ID",
      "Project Tag",
      "Period Start",
      "Period End",
      "Prompt Count",
      "Cached Hits",
      "Cache %",
      "Total Cost (USD)",
    ];

    const csvRows = rows.map((r) => {
      const cacheHitPct =
        r.prompt_count > 0
          ? ((r.cached_hits / r.prompt_count) * 100).toFixed(1)
          : "0";
      return [
        r.client_id,
        r.project_tag,
        r.period_start,
        r.period_end,
        r.prompt_count,
        r.cached_hits,
        cacheHitPct + "%",
        r.total_cost_usd.toFixed(2),
      ].join(",");
    });

    const csv = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sienna-billing-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={rows.length === 0}
      className="flex items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download className="h-4 w-4" />
      Export CSV
    </button>
  );
}
