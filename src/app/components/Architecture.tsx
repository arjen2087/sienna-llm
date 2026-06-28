import { FileCode, Shield, Key, Server, Eye } from "lucide-react";

const steps = [
  {
    icon: FileCode,
    title: "Developer writes prompt in VS Code",
    description: "Sienna's local extension captures the prompt before it leaves the IDE.",
  },
  {
    icon: Eye,
    title: "Sienna strips code and logs metadata",
    description: "Your source code never leaves the machine. Only token count, model, and latency are recorded.",
  },
  {
    icon: Key,
    title: "Sienna appends the hidden corporate key",
    description: "Your team never sees the master key. Sienna injects it at the proxy layer via BYOK.",
  },
  {
    icon: Server,
    title: "Payload reaches OpenAI securely",
    description: "Encrypted transit. No man-in-the-middle. Full audit trail in the Manager's Vault.",
  },
];

export default function Architecture() {
  return (
    <section
      id="architecture"
      className="section-padding mx-auto max-w-7xl py-20 md:py-28"
    >
      <div className="mb-14 space-y-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted">
          Architecture
        </p>
        <h2 className="font-serif text-3xl font-bold text-text-heading md:text-4xl">
          How BYOK Works
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-text-muted">
          Bring Your Own Key. We never store your keys. Sienna acts as a stateless proxy that logs
          only what matters — metadata, not code.
        </p>
      </div>

      {/* Steps */}
      <div className="relative">
        {/* Vertical connector line */}
        <div className="absolute left-5 top-0 h-full w-px bg-border md:left-1/2 md:-translate-x-px" />

        <div className="relative space-y-10 md:space-y-16">
          {steps.map((step, i) => {
            const isLeft = i % 2 === 0;
            const rowClass = isLeft
              ? "md:flex-row"
              : "md:flex-row-reverse";

            return (
              <div
                key={step.title}
                className={`flex flex-col items-start gap-4 ${rowClass} md:items-center md:gap-8`}
              >
                {/* Content */}
                <div className="flex-1 space-y-2 md:px-8">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center border border-border bg-bg">
                      <step.icon className="h-5 w-5 text-terracotta" />
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      Step {i + 1}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-text-heading">
                    {step.title}
                  </h3>
                  <p className="max-w-sm text-sm leading-relaxed text-text-muted">
                    {step.description}
                  </p>
                </div>

                {/* Dot on connector line */}
                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center md:h-12 md:w-12">
                  <div className="h-3 w-3 rounded-full border-2 border-terracotta bg-bg" />
                </div>

                {/* Spacer for right-aligned items on desktop */}
                <div className="flex-1 md:px-8" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Emphasis quote */}
      <div className="mt-16 border-l-2 border-terracotta bg-bg-alt px-6 py-5">
        <p className="font-serif text-lg italic leading-relaxed text-text-heading md:text-xl">
          &ldquo;We track the receipt, not the code.&rdquo;
        </p>
        <p className="mt-2 text-sm text-text-muted">
          Your intellectual property stays yours. Sienna never sees your source.
        </p>
      </div>
    </section>
  );
}
