import { ArrowUpRight } from "lucide-react";
import MockVSCodePanel from "./MockVSCodePanel";
import MockDashboardPanel from "./MockDashboardPanel";

export default function Hero() {
  return (
    <section className="section-padding mx-auto max-w-7xl">
      <div className="flex flex-col gap-12 py-16 md:flex-row md:items-center md:py-24">
        {/* Left: Text */}
        <div className="flex-1 space-y-6">
          <h1 className="font-serif text-4xl font-bold leading-tight tracking-tight text-text-heading md:text-5xl lg:text-6xl">
            Stop bleeding capital on AI token waste.
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-text-muted md:text-lg">
            Sienna is the transparent AI gateway and local VS Code cache that cuts your agency's
            OpenAI bill in half without exposing your source code. Flat rate. Zero overages.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#pricing"
              className="inline-flex items-center gap-1.5 rounded-sm bg-terracotta px-5 py-3 text-sm font-medium text-text-inverse transition-all hover:bg-terracotta-dark"
            >
              See Pricing
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="#architecture"
              className="inline-flex items-center gap-1.5 rounded-sm border border-border px-5 py-3 text-sm font-medium text-text-heading transition-all hover:border-border-strong hover:bg-bg-alt"
            >
              How It Works
            </a>
          </div>
        </div>

        {/* Right: Mock UI panels */}
        <div className="flex-1">
          <div className="relative flex flex-col items-center gap-4 sm:flex-row sm:items-stretch">
            {/* VS Code Panel */}
            <div className="w-full min-w-0 shrink-0 sm:w-56 md:w-64 lg:w-72">
              <MockVSCodePanel />
            </div>
            {/* Dashboard Panel */}
            <div className="w-full min-w-0 shrink-0 sm:w-64 md:w-72 lg:w-80">
              <MockDashboardPanel />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
