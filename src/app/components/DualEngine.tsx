import {
  KeyRound,
  Receipt,
  Bell,
  Database,
  RefreshCw,
  Activity,
} from "lucide-react";
import FeatureBlock from "./FeatureBlock";

const vaultFeatures = [
  {
    icon: KeyRound,
    title: "Virtual Key Masking",
    description:
      "Hide your corporate OpenAI keys. Issue secure virtual keys to contractors without exposing your master credentials.",
  },
  {
    icon: Receipt,
    title: "Client Bill-Back",
    description:
      "Automatically tag tokens by project to invoice your clients with itemized AI usage reports.",
  },
  {
    icon: Bell,
    title: "Slack Watchdog",
    description:
      "Get instant alerts before a rate limit halts your team. Proactive throttling keeps everyone shipping.",
  },
];

const devFeatures = [
  {
    icon: Database,
    title: "Exact-Match Edge Caching",
    description:
      "Instantly return duplicate prompts from local memory. Cost: $0.00. Zero latency, zero API calls.",
  },
  {
    icon: RefreshCw,
    title: "Outage Failover",
    description:
      "If OpenAI goes down, Sienna seamlessly reroutes your prompt to Anthropic. Your workflow never breaks.",
  },
  {
    icon: Activity,
    title: "Real-time Latency Logs",
    description:
      "Track time-to-first-token directly in your IDE. Identify slow models before they waste your budget.",
  },
];

export default function DualEngine() {
  return (
    <section id="features" className="section-padding mx-auto max-w-7xl py-20 md:py-28">
      {/* Section heading */}
      <div className="mb-16 space-y-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted">
          Two engines, one platform
        </p>
        <h2 className="font-serif text-3xl font-bold text-text-heading md:text-4xl">
          The Manager's Vault
        </h2>
      </div>

      <div className="space-y-6">
        {vaultFeatures.map((f, i) => (
          <FeatureBlock
            key={f.title}
            icon={f.icon}
            title={f.title}
            description={f.description}
            side={i % 2 === 0 ? "left" : "right"}
          />
        ))}
      </div>

      {/* Divider */}
      <div className="my-16 flex items-center gap-4">
        <div className="h-px flex-1 bg-border" />
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted">
          &
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="mb-8 space-y-3">
        <h2 className="font-serif text-3xl font-bold text-text-heading md:text-4xl">
          The Developer's Companion
        </h2>
      </div>

      <div className="space-y-6">
        {devFeatures.map((f, i) => (
          <FeatureBlock
            key={f.title}
            icon={f.icon}
            title={f.title}
            description={f.description}
            side={i % 2 === 0 ? "left" : "right"}
          />
        ))}
      </div>
    </section>
  );
}
