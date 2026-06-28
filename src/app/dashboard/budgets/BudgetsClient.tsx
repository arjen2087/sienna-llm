"use client";

import { useState, useTransition, useRef } from "react";
import { upsertBudget } from "./actions";
import {
  Plus,
  X,
  Loader2,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type VirtualKeyInfo = {
  id: string;
  name: string;
  project_tag: string;
  key_prefix: string;
  revoked_at: string | null;
};

type Budget = {
  id: string;
  limit_usd: number;
  current_spend_usd: number;
  period: string;
  virtual_key_id: string;
  virtual_keys: VirtualKeyInfo | null;
};

type SimpleKey = {
  id: string;
  name: string;
  project_tag: string;
};

// ─── Spend Bar ────────────────────────────────────────────────────────────────

function SpendBar({
  spend,
  limit,
}: {
  spend: number;
  limit: number;
}) {
  const pct = Math.min((spend / limit) * 100, 100);
  const isWarning = pct >= 70 && pct < 90;
  const isDanger = pct >= 90;

  const barColor = isDanger
    ? "bg-[#C34F4F]"
    : isWarning
    ? "bg-[#D4A045]"
    : "bg-[#7A8B7B]";

  const textColor = isDanger
    ? "text-[#C34F4F]"
    : isWarning
    ? "text-[#D4A045]"
    : "text-[#7A8B7B]";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${textColor}`}>
          ${spend.toFixed(2)} / ${limit.toFixed(2)}
        </span>
        <span className={`text-xs font-semibold ${textColor}`}>
          {pct.toFixed(1)}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F2EB]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Status Icon ──────────────────────────────────────────────────────────────

function BudgetStatusIcon({ spend, limit }: { spend: number; limit: number }) {
  const pct = (spend / limit) * 100;
  if (pct >= 90)
    return <AlertTriangle className="h-4 w-4 text-[#C34F4F]" />;
  if (pct >= 70)
    return <AlertTriangle className="h-4 w-4 text-[#D4A045]" />;
  return <CheckCircle2 className="h-4 w-4 text-[#7A8B7B]" />;
}

// ─── Set Budget Modal ─────────────────────────────────────────────────────────

function SetBudgetModal({
  virtualKeys,
  onClose,
}: {
  virtualKeys: SimpleKey[];
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const formData = new FormData(formRef.current!);
    startTransition(async () => {
      const result = await upsertBudget(formData);
      if ("error" in result && result.error) {
        setError(result.error);
      } else {
        onClose();
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#C36B4F]" />
            <h2 className="text-base font-semibold text-[#1C1615]">
              Set Budget Limit
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="budget-key"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              Virtual Key
            </label>
            {virtualKeys.length === 0 ? (
              <p className="rounded-lg bg-[#F5F2EB] px-3 py-2.5 text-sm text-[#8A7E73]">
                No active virtual keys. Generate a key first.
              </p>
            ) : (
              <select
                id="budget-key"
                name="virtual_key_id"
                required
                className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
              >
                {virtualKeys.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} ({k.project_tag})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="limit-usd"
                className="mb-1.5 block text-sm font-medium text-[#1C1615]"
              >
                Limit (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8A7E73]">
                  $
                </span>
                <input
                  id="limit-usd"
                  name="limit_usd"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="50.00"
                  className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] py-2.5 pl-7 pr-3 text-sm text-[#1C1615] placeholder:text-[#8A7E73] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="period"
                className="mb-1.5 block text-sm font-medium text-[#1C1615]"
              >
                Period
              </label>
              <select
                id="period"
                name="period"
                className="w-full rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-3 py-2.5 text-sm text-[#1C1615] outline-none focus:border-[#C36B4F] focus:ring-1 focus:ring-[#C36B4F]"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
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
              disabled={isPending || virtualKeys.length === 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C36B4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D] disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Budget"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BudgetsClient({
  budgets,
  virtualKeys,
}: {
  budgets: Budget[];
  virtualKeys: SimpleKey[];
}) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      {/* Set Budget Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[#C36B4F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D]"
        >
          <Plus className="h-4 w-4" />
          Set Budget
        </button>
      </div>

      {/* Budget Cards */}
      {budgets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {budgets.map((budget) => {
            const key = budget.virtual_keys;
            const spend = budget.current_spend_usd ?? 0;
            const limit = budget.limit_usd ?? 1;

            return (
              <div
                key={budget.id}
                className="rounded-lg border border-[#E5E0D8] bg-white p-5"
              >
                {/* Card Header */}
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1C1615]">
                      {key?.name ?? "Unknown Key"}
                    </p>
                    <span className="mt-0.5 inline-block rounded-md bg-[#F5F2EB] px-2 py-0.5 text-xs text-[#8A7E73]">
                      {key?.project_tag ?? "—"}
                    </span>
                  </div>
                  <BudgetStatusIcon spend={spend} limit={limit} />
                </div>

                {/* Spend Bar */}
                <SpendBar spend={spend} limit={limit} />

                {/* Period Badge */}
                <div className="mt-3 flex items-center justify-between">
                  <span className="rounded-full border border-[#E5E0D8] px-2.5 py-0.5 text-xs font-medium capitalize text-[#8A7E73]">
                    {budget.period}
                  </span>
                  <span className="text-xs text-[#8A7E73]">
                    ${(limit - spend).toFixed(2)} remaining
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <SetBudgetModal
          virtualKeys={virtualKeys}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}
