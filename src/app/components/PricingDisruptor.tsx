import { X, Check, ArrowUpRight } from "lucide-react";

const industryTraps = [
  "Unpredictable monthly bills",
  "Punishing overage fees (2–5x base rate)",
  "Penalized for scaling usage",
  "No per-project cost attribution",
  "Shared API keys across the team",
  "Zero caching — pay for every duplicate prompt",
];

const siennaBenefits = [
  "$49 / month flat — no surprises",
  "Zero overage fees, period",
  "Up to 25 developers included",
  "Unlimited exact-match caching",
  "Virtual key masking & audit trails",
  "Client bill-back with one click",
];

export default function PricingDisruptor() {
  return (
    <section id="pricing" className="section-padding mx-auto max-w-7xl py-20 md:py-28">
      <div className="mb-14 space-y-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted">
          Pricing
        </p>
        <h2 className="font-serif text-3xl font-bold text-text-heading md:text-4xl">
          The choice is simple.
        </h2>
      </div>

      <div className="grid gap-6 md:grid-cols-2 md:gap-0">
        {/* Left: Industry (muted, undesirable) */}
        <div className="relative border border-border bg-bg-card p-8 opacity-60 md:p-10">
          <div className="mb-6 space-y-2">
            <h3 className="font-serif text-xl font-semibold text-text-muted line-through">
              Usage-Based Traps
            </h3>
            <p className="font-mono text-sm text-text-muted">The old way</p>
          </div>
          <ul className="space-y-4">
            {industryTraps.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-text-muted">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-terracotta/50" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Sienna (highlighted) */}
        <div className="relative border-2 border-terracotta bg-bg-card p-8 md:-ml-px md:p-10">
          {/* Sage accent top bar */}
          <div className="absolute inset-x-0 top-0 h-1 bg-sage" />

          <div className="mb-6 space-y-2">
            <div className="flex items-center gap-3">
              <h3 className="font-serif text-2xl font-bold text-text-heading">
                Sienna
              </h3>
              <span className="rounded-sm bg-sage/15 px-2 py-0.5 font-mono text-[11px] font-medium text-sage-dark">
                Best value
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-4xl font-bold text-text-heading">$49</span>
              <span className="font-mono text-sm text-text-muted">/ month flat</span>
            </div>
            <p className="text-sm text-text-muted">All features included. No tiers.</p>
          </div>

          <ul className="space-y-4">
            {siennaBenefits.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-text-heading">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <a
              href="#"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm bg-terracotta px-5 py-3 text-sm font-medium text-text-inverse transition-all hover:bg-terracotta-dark md:w-auto"
            >
              Deploy Extension
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
