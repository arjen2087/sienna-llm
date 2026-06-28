import { Gauge, Clock, Zap, Terminal } from "lucide-react";

export default function MockVSCodePanel() {
  return (
    <div className="flex flex-col border border-border bg-bg-card font-mono text-xs">
      {/* Fake title bar */}
      <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
        <div className="h-2.5 w-2.5 rounded-full bg-terracotta" />
        <div className="h-2.5 w-2.5 rounded-full border border-border-strong" />
        <div className="h-2.5 w-2.5 rounded-full border border-border-strong" />
        <span className="ml-2 text-[10px] uppercase tracking-widest text-text-muted">
          SIDEBAR — DEVELOPER BUDGET
        </span>
      </div>

      {/* Budget gauge */}
      <div className="space-y-3 border-b border-border px-4 py-4">
        <div className="flex items-center gap-2">
          <Gauge className="h-3.5 w-3.5 text-terracotta" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Daily Budget
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-lg font-bold text-text-heading">
            $1.42
          </span>
          <span className="font-mono text-xs text-text-muted">/ $5.00</span>
        </div>
        {/* Gauge bar */}
        <div className="h-1.5 w-full bg-gauge-track">
          <div
            className="h-full bg-terracotta transition-all"
            style={{ width: "28%" }}
          />
        </div>
        <div className="flex items-center justify-between text-text-muted">
          <span className="text-[10px]">28% consumed</span>
          <span className="text-[10px]">Resets in 6h 42m</span>
        </div>
      </div>

      {/* Latency tracker */}
      <div className="space-y-3 px-4 py-4">
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-sage" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Latency (TTFT)
          </span>
        </div>
        <div className="space-y-1.5">
          {[
            { label: "Last request", value: "432ms", color: "text-terracotta" },
            { label: "Avg today", value: "387ms", color: "text-sage" },
            { label: "Cache hit", value: "12ms", color: "text-sage" },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between">
              <span className="text-text-muted">{row.label}</span>
              <span className={`font-medium ${row.color}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom status */}
      <div className="flex items-center gap-2 border-t border-border px-4 py-2 text-text-muted">
        <Zap className="h-3 w-3 text-sage" />
        <span className="text-[10px]">Cache active — 14 hits today</span>
      </div>
    </div>
  );
}
