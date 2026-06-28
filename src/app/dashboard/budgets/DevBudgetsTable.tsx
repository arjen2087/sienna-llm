"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updateBudgetLimit } from "./actions";
import {
  Pencil,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Users,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type DevBudgetRow = {
  id: string;            // budgets.id
  keyName: string;       // virtual_keys.name (serves as "developer name")
  projectTag: string;    // virtual_keys.project_tag
  period: string;        // budgets.period
  limitUsd: number;      // budgets.limit_usd
  spentUsd: number;      // derived: sum of billing_records.total_cost_usd for this project_tag
};

// ─── Spend Bar ────────────────────────────────────────────────────────────────

function SpendBar({ spent, limit }: { spent: number; limit: number }) {
  const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const isDanger  = pct >= 90;
  const isWarning = pct >= 70 && pct < 90;

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#F5F2EB]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isDanger ? "bg-[#C34F4F]" : isWarning ? "bg-[#D4A045]" : "bg-[#7A8B7B]"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        className={`text-xs font-medium tabular-nums ${
          isDanger ? "text-[#C34F4F]" : isWarning ? "text-[#D4A045]" : "text-[#8A7E73]"
        }`}
      >
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}

// ─── Status Icon ──────────────────────────────────────────────────────────────

function StatusIcon({ spent, limit }: { spent: number; limit: number }) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  if (pct >= 90) return <AlertTriangle className="h-3.5 w-3.5 text-[#C34F4F]" />;
  if (pct >= 70) return <AlertTriangle className="h-3.5 w-3.5 text-[#D4A045]" />;
  return <CheckCircle2 className="h-3.5 w-3.5 text-[#7A8B7B]" />;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message, type }: { message: string; type: "success" | "error" }) {
  return (
    <div
      className={`fixed bottom-6 right-6 z-[100] flex items-center gap-2.5 rounded-xl border px-4 py-3 shadow-lg transition-all animate-in fade-in slide-in-from-bottom-4 duration-300 ${
        type === "success"
          ? "border-[#B8CDBA] bg-[#F0F4F0] text-[#3D5C3E]"
          : "border-[#F5C6BC] bg-[#FEF2F0] text-[#C34F4F]"
      }`}
    >
      {type === "success" ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      )}
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

// ─── Edit Limit Modal ─────────────────────────────────────────────────────────

function EditLimitModal({
  row,
  onClose,
  onSaved,
}: {
  row: DevBudgetRow;
  onClose: () => void;
  onSaved: (budgetId: string, newLimit: number) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the input when modal opens
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = inputRef.current?.value ?? "";
    const newLimit = parseFloat(raw);
    setError(null);

    if (isNaN(newLimit) || newLimit <= 0) {
      setError("Enter a valid positive number.");
      return;
    }

    startTransition(async () => {
      const result = await updateBudgetLimit(row.id, newLimit);
      if ("error" in result && result.error) {
        setError(result.error);
      } else {
        onSaved(row.id, newLimit);
      }
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-sm rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#C36B4F]" />
            <h2 className="text-base font-semibold text-[#1C1615]">Edit Budget Limit</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Context */}
        <div className="mb-4 rounded-lg bg-[#FDFBF7] px-3 py-2.5">
          <p className="text-xs font-medium text-[#8A7E73]">Key / Developer</p>
          <p className="mt-0.5 text-sm font-semibold text-[#1C1615]">{row.keyName}</p>
          <span className="mt-1 inline-block rounded-md bg-[#F5F2EB] px-2 py-0.5 text-xs text-[#8A7E73]">
            {row.projectTag} · {row.period}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-limit"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              New Limit (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8A7E73]">
                $
              </span>
              <input
                ref={inputRef}
                id="new-limit"
                type="number"
                min="0.01"
                step="0.01"
                defaultValue={row.limitUsd.toFixed(2)}
                required
                className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] py-2.5 pl-7 pr-3 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
              />
            </div>
            <p className="mt-1 text-xs text-[#8A7E73]">
              Current limit: ${row.limitUsd.toFixed(2)} · Spent: ${row.spentUsd.toFixed(4)}
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs text-[#C34F4F]">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#E5E0D8] py-2.5 text-sm font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C36B4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D] disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Limit"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Dev Budgets Table ────────────────────────────────────────────────────────

export default function DevBudgetsTable({ rows }: { rows: DevBudgetRow[] }) {
  const router = useRouter();
  const [data, setData] = useState<DevBudgetRow[]>(rows);
  const [editing, setEditing] = useState<DevBudgetRow | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Auto-dismiss toast after 3s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Empty State ──
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F2EB]">
          <Users className="h-7 w-7 text-[#C36B4F]" />
        </div>
        <h3 className="text-base font-semibold text-[#1C1615]">No developer budgets yet</h3>
        <p className="mt-2 max-w-xs text-sm text-[#8A7E73]">
          Use the &ldquo;Set Budget&rdquo; button above to assign a spending limit to a virtual key.
        </p>
      </div>
    );
  }

  // ── Optimistic update: patch limit in local state, revalidate server cache ──
  function handleSaved(budgetId: string, newLimit: number) {
    setData((prev) =>
      prev.map((r) => (r.id === budgetId ? { ...r, limitUsd: newLimit } : r))
    );
    setEditing(null);
    setToast({ message: "Budget limit updated successfully.", type: "success" });
    router.refresh(); // sync RSC cache
  }

  // ── Summary KPIs ──
  const totalAllocated = data.reduce((s, r) => s + r.limitUsd, 0);
  const totalSpent     = data.reduce((s, r) => s + r.spentUsd, 0);
  const overBudget     = data.filter((r) => r.spentUsd > r.limitUsd).length;

  return (
    <>
      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Allocated", value: `$${totalAllocated.toFixed(2)}`, sub: `across ${data.length} keys` },
          { label: "Total Spent",     value: `$${totalSpent.toFixed(4)}`,     sub: "all billing records" },
          { label: "Over Budget",     value: overBudget.toString(),            sub: overBudget > 0 ? "keys exceeded limit" : "all within limits" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-[#E5E0D8] bg-white px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#8A7E73]">{kpi.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1C1615]">{kpi.value}</p>
            <p className="mt-1 text-xs text-[#8A7E73]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Table ── */}
      <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
        <div className="border-b border-[#E5E0D8] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#1C1615]">
            Developer Budget Limits
            <span className="ml-2 rounded-full bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
              {data.length}
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
                {[
                  "Developer / Key",
                  "Project Tag",
                  "Period",
                  "Allocated Budget",
                  "Spent",
                  "Remaining",
                  "Utilisation",
                  "Actions",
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
              {data.map((row) => {
                const remaining = row.limitUsd - row.spentUsd;
                const isOver    = remaining < 0;

                return (
                  <tr
                    key={row.id}
                    className="border-b border-[#E5E0D8] transition-colors last:border-0 hover:bg-[#F5F2EB]"
                  >
                    {/* Developer / Key Name */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <StatusIcon spent={row.spentUsd} limit={row.limitUsd} />
                        <span className="font-medium text-[#1C1615]">{row.keyName}</span>
                      </div>
                    </td>

                    {/* Project Tag */}
                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
                        {row.projectTag}
                      </span>
                    </td>

                    {/* Period */}
                    <td className="px-5 py-3.5">
                      <span className="rounded-full border border-[#E5E0D8] px-2.5 py-0.5 text-xs font-medium capitalize text-[#8A7E73]">
                        {row.period}
                      </span>
                    </td>

                    {/* Allocated Budget */}
                    <td className="px-5 py-3.5 font-medium tabular-nums text-[#1C1615]">
                      ${row.limitUsd.toFixed(2)}
                    </td>

                    {/* Spent */}
                    <td className="px-5 py-3.5 tabular-nums text-[#1C1615]">
                      ${row.spentUsd.toFixed(4)}
                    </td>

                    {/* Remaining */}
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-medium tabular-nums ${
                          isOver ? "text-[#C34F4F]" : "text-[#7A8B7B]"
                        }`}
                      >
                        {isOver ? "-" : ""}${Math.abs(remaining).toFixed(2)}
                      </span>
                    </td>

                    {/* Utilisation Bar */}
                    <td className="px-5 py-3.5">
                      <SpendBar spent={row.spentUsd} limit={row.limitUsd} />
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(row)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] px-2.5 py-1.5 text-xs font-medium text-[#1C1615] transition-colors hover:border-[#C36B4F] hover:text-[#C36B4F]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit Limit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Edit Limit Modal ── */}
      {editing && (
        <EditLimitModal
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      {/* ── Toast ── */}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
}
