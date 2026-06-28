"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("[Sienna · Dashboard Error Boundary]", {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    });
  }, [error]);

  return (
    /*
     * This component only fills the <main> content column inside
     * dashboard/layout.tsx. The sidebar is rendered by the layout and
     * sits outside this boundary — it remains fully interactive even
     * when a specific route segment crashes.
     */
    <div className="flex h-full flex-col items-center justify-center py-16">
      {/* Inner card */}
      <div className="w-full max-w-lg rounded-2xl border border-[#E5E0D8] bg-white p-10 shadow-sm">
        {/* Top row: icon + status badge */}
        <div className="mb-6 flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDF2EF]">
            <AlertTriangle
              className="h-5 w-5 text-[#C36B4F]"
              strokeWidth={1.75}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5D8D0] bg-[#FDF2EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#C36B4F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C36B4F]" />
            Section Unavailable
          </span>
        </div>

        <h2 className="mb-2 font-serif text-xl font-semibold text-[#1C1615]">
          This view encountered an error
        </h2>

        <p className="mb-6 text-sm leading-relaxed text-[#8A7E73]">
          Only this section failed to load. Your sidebar and all other tabs are
          still fully operational — feel free to navigate away while we
          investigate.
        </p>

        {/* Error digest */}
        {error.digest && (
          <div className="mb-6 rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-4 py-3">
            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#8A7E73]">
              Error ID
            </p>
            <p className="font-mono text-xs text-[#2D241C]">{error.digest}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* Primary: retry */}
          <button
            type="button"
            onClick={reset}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C36B4F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#A8573D] active:scale-[0.98]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>

          {/* Secondary: escape to overview */}
          <Link
            href="/dashboard"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-5 py-2.5 text-sm font-semibold text-[#1C1615] transition-all duration-150 hover:bg-[#F5F2EB] active:scale-[0.98]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#8A7E73]" />
            Back to Overview
          </Link>
        </div>
      </div>

      {/* Subtle hint */}
      <p className="mt-5 text-xs text-[#8A7E73]">
        Persistent issues?{" "}
        <a
          href="mailto:support@sienna.ai"
          className="underline underline-offset-2 hover:text-[#C36B4F]"
        >
          Contact support
        </a>
      </p>
    </div>
  );
}
