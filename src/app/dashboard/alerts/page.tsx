import { createClient } from "@/lib/supabase/server";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  ShieldCheck,
  XCircle,
} from "lucide-react";

export const metadata = {
  title: "Watchdog Alerts — Sienna",
  description: "Monitor AI provider health and review active alert events.",
};

// ─── Types ────────────────────────────────────────────────────────────────────

type Alert = {
  id: string;
  provider: string;
  severity: "info" | "warning" | "critical";
  message: string;
  created_at: string;
  resolved_at: string | null;
};

// ─── Provider Health Card ─────────────────────────────────────────────────────

const PROVIDERS = [
  { name: "OpenAI", acronym: "OAI" },
  { name: "Anthropic", acronym: "ANT" },
  { name: "Google Vertex AI", acronym: "GGL" },
  { name: "Cohere", acronym: "COH" },
];

function ProviderCard({
  name,
  acronym,
  alerts,
}: {
  name: string;
  acronym: string;
  alerts: Alert[];
}) {
  const activeAlerts = alerts.filter(
    (a) => !a.resolved_at && a.provider === name
  );
  const hasCritical = activeAlerts.some((a) => a.severity === "critical");
  const hasWarning = activeAlerts.some((a) => a.severity === "warning");

  const status = hasCritical
    ? "critical"
    : hasWarning
    ? "degraded"
    : "operational";

  const statusConfig = {
    operational: {
      label: "Operational",
      dot: "bg-[#7A8B7B]",
      ping: "bg-[#7A8B7B]",
      text: "text-[#7A8B7B]",
      badge: "bg-[#F0F4F0] text-[#7A8B7B]",
    },
    degraded: {
      label: "Degraded",
      dot: "bg-[#D4A045]",
      ping: "bg-[#D4A045]",
      text: "text-[#D4A045]",
      badge: "bg-[#FFF9F0] text-[#D4A045]",
    },
    critical: {
      label: "Incident",
      dot: "bg-[#C34F4F]",
      ping: "bg-[#C34F4F]",
      text: "text-[#C34F4F]",
      badge: "bg-[#FEF2F2] text-[#C34F4F]",
    },
  };

  const cfg = statusConfig[status];

  return (
    <div className="flex items-center justify-between rounded-lg border border-[#E5E0D8] bg-white px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2EB] font-mono text-xs font-semibold text-[#8A7E73]">
          {acronym}
        </div>
        <div>
          <p className="text-sm font-medium text-[#1C1615]">{name}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              {status !== "operational" && (
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${cfg.ping}`}
                />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${cfg.dot}`}
              />
            </span>
            <span className={`text-xs font-medium ${cfg.text}`}>
              {cfg.label}
            </span>
          </div>
        </div>
      </div>
      {activeAlerts.length > 0 && (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.badge}`}
        >
          {activeAlerts.length} alert{activeAlerts.length > 1 ? "s" : ""}
        </span>
      )}
    </div>
  );
}

// ─── Alert Row ────────────────────────────────────────────────────────────────

function AlertRow({ alert }: { alert: Alert }) {
  const icons = {
    info: <Info className="h-4 w-4 flex-shrink-0 text-[#8A7E73]" />,
    warning: (
      <AlertTriangle className="h-4 w-4 flex-shrink-0 text-[#D4A045]" />
    ),
    critical: <XCircle className="h-4 w-4 flex-shrink-0 text-[#C34F4F]" />,
  };

  const bgColors = {
    info: "hover:bg-[#F5F2EB]",
    warning: "bg-[#FFF9F0] hover:bg-[#FFF4E5]",
    critical: "bg-[#FEF2F2] hover:bg-[#FDE8E8]",
  };

  const badgeColors = {
    info: "bg-[#F5F2EB] text-[#8A7E73]",
    warning: "bg-[#FFF0D6] text-[#D4A045]",
    critical: "bg-[#FEE2E2] text-[#C34F4F]",
  };

  return (
    <div
      className={`flex items-start gap-3 border-b border-[#E5E0D8] px-5 py-3.5 transition-colors last:border-0 ${bgColors[alert.severity]}`}
    >
      {icons[alert.severity]}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-[#1C1615]">
            {alert.provider}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${badgeColors[alert.severity]}`}
          >
            {alert.severity}
          </span>
          {alert.resolved_at && (
            <span className="flex items-center gap-1 rounded-full bg-[#F0F4F0] px-2 py-0.5 text-xs font-medium text-[#7A8B7B]">
              <CheckCircle2 className="h-3 w-3" />
              Resolved
            </span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-[#8A7E73]">{alert.message}</p>
        <p className="mt-1 text-xs text-[#8A7E73]">
          {new Date(alert.created_at).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AlertsPage() {
  const supabase = await createClient();

  const { data: alerts } = await supabase
    .from("watchdog_alerts")
    .select("id, provider, severity, message, created_at, resolved_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const allAlerts = (alerts ?? []) as Alert[];
  const activeCount = allAlerts.filter((a) => !a.resolved_at).length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* ─── Header ─── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#1C1615]">
            Watchdog Alerts
          </h1>
          <p className="mt-1 text-sm text-[#8A7E73]">
            Real-time health monitoring for every AI provider your gateway
            touches.
          </p>
        </div>
        {activeCount > 0 && (
          <span className="flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-3 py-1.5 text-sm font-medium text-[#C34F4F]">
            <Bell className="h-4 w-4" />
            {activeCount} active alert{activeCount > 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* ─── Provider Health Grid ─── */}
      <div>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-[#8A7E73]">
          Provider Status
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PROVIDERS.map((p) => (
            <ProviderCard
              key={p.name}
              name={p.name}
              acronym={p.acronym}
              alerts={allAlerts}
            />
          ))}
        </div>
      </div>

      {/* ─── Alert Feed ─── */}
      {allAlerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E0D8] bg-white py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F0F4F0]">
            <ShieldCheck className="h-7 w-7 text-[#7A8B7B]" />
          </div>
          <h3 className="text-base font-semibold text-[#1C1615]">
            All systems operational
          </h3>
          <p className="mt-2 max-w-sm text-sm text-[#8A7E73]">
            Watchdog is running and monitoring all providers. No alerts have
            been triggered.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white">
          <div className="border-b border-[#E5E0D8] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#1C1615]">
              Alert Feed
              <span className="ml-2 rounded-full bg-[#F5F2EB] px-2 py-0.5 text-xs font-medium text-[#8A7E73]">
                {allAlerts.length}
              </span>
            </h2>
          </div>
          <div>
            {allAlerts.map((alert) => (
              <AlertRow key={alert.id} alert={alert} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
