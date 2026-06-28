import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  Database,
  DollarSign,
  Download,
  Users,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

/* ─── Types (column names verified against working sibling pages) ─── */

// Columns confirmed by: dashboard/keys/page.tsx & keys/actions.ts
type VirtualKey = {
  id: string;
  name: string | null;
  project_tag: string | null;
  key_prefix: string | null;
  revoked_at: string | null;
  created_at: string | null;
};

// Columns confirmed by: dashboard/budgets/page.tsx & budgets/actions.ts
type Budget = {
  id: string;
  limit_usd: number | null;
  current_spend_usd: number | null;
  period: string | null;
  virtual_key_id: string | null;
  virtual_keys?:
    | {
        name: string | null;
        project_tag: string | null;
      }[]
    | null;
};

// Columns confirmed by: dashboard/billing/page.tsx
type BillingRecord = {
  id: string;
  total_cost_usd: number | null;
  project_tag: string | null;
  prompt_count: number | null;
  cached_hits: number | null;
};

// Columns confirmed by: dashboard/settings/page.tsx
type Profile = {
  id: string;
  full_name: string | null;
  agency_name: string | null;
};

// Columns confirmed by: dashboard/alerts/page.tsx
type WatchdogAlert = {
  id: string;
  provider: string;
  severity: "info" | "warning" | "critical";
  message: string;
  created_at: string;
  resolved_at: string | null;
};

/* ─── Helpers ─── */

function TrendIcon({ trend }: { trend: "up" | "down" }) {
  if (trend === "up") return <ArrowUp className="h-3 w-3 text-[#7A8B7B]" />;
  return <ArrowDown className="h-3 w-3 text-[#C34F4F]" />;
}

function StatusDot({
  status,
}: {
  status: "operational" | "degraded" | "warning";
}) {
  const colors = {
    operational: "bg-[#7A8B7B]",
    degraded: "bg-[#D4A045]",
    warning: "bg-[#C34F4F]",
  };
  return <span className={`inline-block h-2 w-2 rounded-full ${colors[status]}`} />;
}

function getInitials(name: string | null, prefix: string | null): string {
  if (name) {
    return name
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  if (prefix) return prefix.slice(0, 2).toUpperCase();
  return "??";
}

/* ─── Page ─── */

export default async function DashboardOverview() {
  const supabase = await createClient();

  // ── Fetch all data sources in parallel ──
  // billing_records has NO .limit() so we always aggregate every row.
  const [
    { data: rawKeys,     error: keysError     },
    { data: rawBudgets,  error: budgetsError  },
    { data: rawBills,    error: billsError    },
    { data: rawProfile,  error: profileError  },
    { data: rawAlerts,   error: alertsError   },
  ] = await Promise.all([
    // virtual_keys — columns verified against keys/page.tsx
    supabase
      .from("virtual_keys")
      .select("id, name, project_tag, key_prefix, revoked_at, created_at")
      .is("revoked_at", null)
      .order("created_at", { ascending: false })
      .limit(10),

    // budgets — table name + columns verified against budgets/page.tsx & budgets/actions.ts
    supabase
      .from("budgets")
      .select(
        "id, limit_usd, current_spend_usd, period, virtual_key_id, virtual_keys(name, project_tag)"
      )
      .order("limit_usd", { ascending: false })
      .limit(10),

    // billing_records — NO limit: fetch ALL rows to compute accurate totals
    supabase
      .from("billing_records")
      .select("id, total_cost_usd, project_tag, prompt_count, cached_hits"),

    // profiles — verified against settings/page.tsx
    supabase
      .from("profiles")
      .select("id, full_name, agency_name")
      .limit(1)
      .single(),

    // watchdog_alerts — columns verified against alerts/page.tsx
    supabase
      .from("watchdog_alerts")
      .select("id, provider, severity, message, created_at, resolved_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const keys: VirtualKey[]        = rawKeys    ?? [];
  const budgets: Budget[]         = rawBudgets ?? [];
  const bills: BillingRecord[]    = rawBills   ?? [];
  const profile: Profile | null   = rawProfile ?? null;
  const alerts: WatchdogAlert[]   = (rawAlerts ?? []) as WatchdogAlert[];

  // ── Collect any Supabase errors for the dev banner ──
  const queryErrors: string[] = [
    keysError    && `virtual_keys: ${keysError.message}`,
    budgetsError && `budgets: ${budgetsError.message}`,
    billsError   && `billing_records: ${billsError.message}`,
    profileError && profileError.code !== "PGRST116" && `profiles: ${profileError.message}`,
    alertsError  && `watchdog_alerts: ${alertsError.message}`,
  ].filter(Boolean) as string[];

  // ── KPI derivations ──

  // Sum every billing_record row — no limit was applied, so this is accurate.
  const totalSpend   = bills.reduce((s, b) => s + (b.total_cost_usd ?? 0), 0);
  const totalPrompts = bills.reduce((s, b) => s + (b.prompt_count   ?? 0), 0);
  const totalCached  = bills.reduce((s, b) => s + (b.cached_hits    ?? 0), 0);
  const cacheRate    = totalPrompts > 0 ? (totalCached / totalPrompts) * 100 : 0;

  // Per-project spend lookup: project_tag → cumulative spend from billing_records
  const spendByProject = bills.reduce<Record<string, number>>((acc, b) => {
    const tag = b.project_tag ?? "__untagged__";
    acc[tag] = (acc[tag] ?? 0) + (b.total_cost_usd ?? 0);
    return acc;
  }, {});

  // Budget Utilisation: actual billing spend vs. total allocated caps
  const totalBudgetCap = budgets.reduce((s, b) => s + (b.limit_usd ?? 0), 0);
  const utilPct        = totalBudgetCap > 0 ? (totalSpend / totalBudgetCap) * 100 : null;

  const activeKeyCount = keys.length;

  const kpiCards = [
    {
      label:  "Total API Spend",
      value:  `$${totalSpend.toFixed(2)}`,
      change: `${totalPrompts.toLocaleString()} prompts · ${cacheRate.toFixed(1)}% cached`,
      trend:  "up" as const,
      icon:   DollarSign,
      accent: false,
    },
    {
      label:  "Budget Utilisation",
      value:  utilPct !== null ? `${utilPct.toFixed(1)}%` : "—",
      change: `$${totalSpend.toFixed(2)} of $${totalBudgetCap.toFixed(2)}`,
      trend:  "up" as const,
      icon:   Zap,
      accent: true,
    },
    {
      label:  "Active Keys",
      value:  `${activeKeyCount}`,
      change: "non-revoked virtual keys",
      trend:  "up" as const,
      icon:   Users,
      accent: false,
    },
    {
      label:  "Avg Latency",
      value:  "412ms",
      change: "-8.2% from last week",
      trend:  "down" as const,
      icon:   Clock,
      accent: false,
    },
  ];

  // ── Watchdog: derive per-provider status from live alert rows ──
  const WATCHED_PROVIDERS = ["OpenAI", "Anthropic", "Google Vertex AI", "Cohere"];

  const activeAlerts = alerts.filter((a) => !a.resolved_at);

  // Most recent unresolved alert — shown as the flagged event card
  const latestAlert = activeAlerts[0] ?? null;

  // Per-provider status: critical > degraded > operational
  const watchdogStatuses = WATCHED_PROVIDERS.map((provider) => {
    const providerActiveAlerts = activeAlerts.filter(
      (a) => a.provider === provider
    );
    const hasCritical = providerActiveAlerts.some((a) => a.severity === "critical");
    const hasWarning  = providerActiveAlerts.some((a) => a.severity === "warning");
    const status = hasCritical
      ? ("critical" as const)
      : hasWarning
      ? ("degraded" as const)
      : ("operational" as const);
    return { provider, status };
  });

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Dev-only error banner ─── */}
      {queryErrors.length > 0 && process.env.NODE_ENV === "development" && (
        <div className="rounded-lg border border-[#F5C6BC] bg-[#FEF2F0] px-5 py-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#C34F4F]">
            ⚠ Supabase Query Errors (dev only)
          </p>
          {queryErrors.map((e) => (
            <p key={e} className="font-mono text-xs text-[#C34F4F]">
              {e}
            </p>
          ))}
          <p className="mt-2 text-xs text-[#8A7E73]">
            Check table names, column names, and RLS policies. This banner is
            hidden in production.
          </p>
        </div>
      )}

      {/* ─── Section A: KPI Ribbon ─── */}
      <div className="grid grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border border-[#E5E0D8] bg-white px-5 py-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#8A7E73]">
                {kpi.label}
              </span>
              <kpi.icon
                className={`h-4 w-4 ${kpi.accent ? "text-[#7A8B7B]" : "text-[#8A7E73]"}`}
              />
            </div>
            <div className="mt-2">
              <span
                className={`text-2xl font-semibold tracking-tight ${
                  kpi.accent ? "text-[#7A8B7B]" : "text-[#1C1615]"
                }`}
              >
                {kpi.value}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-[#8A7E73]">
              <TrendIcon trend={kpi.trend} />
              {kpi.change}
            </div>
          </div>
        ))}
      </div>

      {/* ─── Section B: Developer Budget Overview ─── */}
      <div className="rounded-lg border border-[#E5E0D8] bg-white">
        <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#1C1615]">
              Developer Budget Overview
            </h2>
            {profile && (
              <p className="mt-0.5 text-xs text-[#8A7E73]">
                {profile.full_name ?? profile.agency_name ?? "Your account"}
              </p>
            )}
          </div>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-md border border-[#E5E0D8] px-3 py-1.5 text-xs font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E0D8] bg-[#FDFBF7]">
                {["Key / Project", "Period", "Cap", "Spent", "Remaining", "Util %"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8A7E73] last:text-right"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {budgets.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-[#8A7E73]"
                  >
                    No budgets found.{" "}
                    <a
                      href="/dashboard/budgets"
                      className="text-[#C36B4F] hover:underline"
                    >
                      Create one →
                    </a>
                  </td>
                </tr>
              ) : (
                budgets.map((budget) => {
                  const vkArr = Array.isArray(budget.virtual_keys)
                    ? budget.virtual_keys
                    : [];
                  const vk      = vkArr[0] ?? null;
                  const label   = vk?.name ?? vk?.project_tag ?? budget.virtual_key_id ?? "—";
                  const cap     = budget.limit_usd ?? 0;

                  // Derive actual spend from billing_records by matching project_tag.
                  // Falls back to budget.current_spend_usd if no billing rows match.
                  const projectTag = vk?.project_tag ?? null;
                  const spent =
                    projectTag !== null && spendByProject[projectTag] !== undefined
                      ? spendByProject[projectTag]
                      : (budget.current_spend_usd ?? 0);

                  const rem  = cap - spent;
                  const util = cap > 0 ? (spent / cap) * 100 : 0;

                  return (
                    <tr
                      key={budget.id}
                      className="border-b border-[#E5E0D8] transition-colors hover:bg-[#F5F2EB]"
                    >
                      <td className="px-5 py-3.5 font-medium text-[#1C1615]">
                        {label}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-[#8A7E73]">
                        {budget.period ?? "—"}
                      </td>
                      <td className="px-5 py-3.5 text-[#1C1615]">
                        ${cap.toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5 text-[#1C1615]">
                        ${spent.toFixed(2)}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-medium ${
                          rem < 0 ? "text-[#C34F4F]" : "text-[#7A8B7B]"
                        }`}
                      >
                        ${rem.toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#8A7E73]">
                        {util.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Section C: Split Bottom Row ─── */}
      <div className="grid grid-cols-2 gap-4">
        {/* Left: Virtual Key Activity */}
        <div className="rounded-lg border border-[#E5E0D8] bg-white">
          <div className="border-b border-[#E5E0D8] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#1C1615]">
              Virtual Key Activity
            </h2>
          </div>
          <div className="divide-y divide-[#E5E0D8]">
            {keys.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-[#8A7E73]">
                No active virtual keys found.{" "}
                <a
                  href="/dashboard/keys"
                  className="text-[#C36B4F] hover:underline"
                >
                  Generate one →
                </a>
              </div>
            ) : (
              keys.map((key) => {
                const initials    = getInitials(key.name, key.key_prefix);
                const displayName = key.name ?? key.key_prefix ?? "Unnamed Key";
                const subLabel    = key.project_tag ?? "—";

                return (
                  <div
                    key={key.id}
                    className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-[#F5F2EB]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F2EB] text-xs font-medium text-[#7A8B7B]">
                        {initials}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#1C1615]">
                          {displayName}
                        </p>
                        <p className="text-xs text-[#8A7E73]">{subLabel}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs text-[#8A7E73]">
                        {key.key_prefix ?? "—"}
                      </p>
                      <p className="text-xs text-[#8A7E73]">
                        {key.created_at
                          ? new Date(key.created_at).toLocaleDateString("en-US", {
                              month: "short",
                              day:   "numeric",
                            })
                          : "—"}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Watchdog API Health */}
        <div className="rounded-lg border border-[#E5E0D8] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#1C1615]">
              Watchdog API Health
            </h2>
            {activeAlerts.length > 0 && (
              <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-xs font-medium text-[#C34F4F]">
                {activeAlerts.length} active
              </span>
            )}
          </div>
          <div className="divide-y divide-[#E5E0D8]">
            {watchdogStatuses.map((provider) => {
              const statusLabel =
                provider.status === "operational"
                  ? "Operational"
                  : provider.status === "critical"
                  ? "Incident"
                  : "Degraded";
              const statusColor =
                provider.status === "operational"
                  ? "text-[#7A8B7B]"
                  : provider.status === "critical"
                  ? "text-[#C34F4F]"
                  : "text-[#D4A045]";
              return (
                <div
                  key={provider.provider}
                  className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-[#F5F2EB]"
                >
                  <div className="flex items-center gap-3">
                    <StatusDot status={provider.status === "critical" ? "warning" : provider.status} />
                    <span className="text-sm font-medium text-[#1C1615]">
                      {provider.provider}
                    </span>
                  </div>
                  <span className={`text-xs font-medium ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>
              );
            })}

            {/* Latest unresolved alert — or all-clear banner */}
            {latestAlert ? (
              <div
                className={`flex items-start gap-3 px-5 py-3 transition-colors ${
                  latestAlert.severity === "critical"
                    ? "bg-[#FEF2F2] hover:bg-[#FDE8E8]"
                    : "bg-[#FFF9F0] hover:bg-[#FFF4E5]"
                }`}
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
                    latestAlert.severity === "critical"
                      ? "text-[#C34F4F]"
                      : "text-[#D4A045]"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-[#1C1615]">
                    {latestAlert.provider} — {latestAlert.severity === "critical" ? "Incident" : "Warning"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8A7E73]">
                    {latestAlert.message}
                  </p>
                  <p
                    className={`mt-1 text-xs font-medium ${
                      latestAlert.severity === "critical"
                        ? "text-[#C34F4F]"
                        : "text-[#D4A045]"
                    }`}
                  >
                    {new Date(latestAlert.created_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-5 py-3 text-xs text-[#7A8B7B]">
                <Database className="h-3.5 w-3.5" />
                All systems operational — no active alerts
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
