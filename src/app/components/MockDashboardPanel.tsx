import { TrendingDown, Users, DollarSign, Shield } from "lucide-react";

export default function MockDashboardPanel() {
  return (
    <div className="flex flex-col border border-border bg-bg-card font-mono text-xs">
      {/* Fake title bar */}
      <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
        <div className="h-2.5 w-2.5 rounded-full bg-sage" />
        <div className="h-2.5 w-2.5 rounded-full border border-border-strong" />
        <div className="h-2.5 w-2.5 rounded-full border border-border-strong" />
        <span className="ml-2 text-[10px] uppercase tracking-widest text-text-muted">
          MANAGER'S VAULT — OVERVIEW
        </span>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-px bg-border">
        <div className="space-y-1 bg-bg-card p-4">
          <div className="flex items-center gap-1.5">
            <TrendingDown className="h-3.5 w-3.5 text-sage" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Total Saved
            </span>
          </div>
          <p className="font-mono text-lg font-bold text-sage">$3,284</p>
          <p className="text-[10px] text-text-muted">vs. last month</p>
        </div>
        <div className="space-y-1 bg-bg-card p-4">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-terracotta" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Active Devs
            </span>
          </div>
          <p className="font-mono text-lg font-bold text-text-heading">18</p>
          <p className="text-[10px] text-text-muted">of 25 seats</p>
        </div>
        <div className="space-y-1 bg-bg-card p-4">
          <div className="flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-text-muted" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Avg Cost / Dev
            </span>
          </div>
          <p className="font-mono text-lg font-bold text-text-heading">$86</p>
          <p className="text-[10px] text-text-muted">per month</p>
        </div>
        <div className="space-y-1 bg-bg-card p-4">
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-terracotta" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Cache Hit Rate
            </span>
          </div>
          <p className="font-mono text-lg font-bold text-text-heading">47%</p>
          <p className="text-[10px] text-text-muted">+12% this week</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-4 py-2 text-text-muted">
        <span className="text-[10px]">Last sync: just now</span>
        <span className="flex items-center gap-1 text-[10px]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" />
          All systems green
        </span>
      </div>
    </div>
  );
}
