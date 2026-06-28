"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: RootErrorProps) {
  useEffect(() => {
    console.error("[Sienna · Root Error Boundary]", {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    });
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FDFBF7] px-6">
      {/* Card */}
      <div className="w-full max-w-md rounded-2xl border border-[#E5E0D8] bg-white p-10 shadow-sm">
        {/* Icon badge */}
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FDF2EF]">
          <AlertTriangle className="h-6 w-6 text-[#C36B4F]" strokeWidth={1.75} />
        </div>

        {/* Wordmark */}
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-[#C36B4F]">
          Sienna
        </p>

        <h1 className="mb-2 font-serif text-2xl font-semibold text-[#1C1615]">
          Something went wrong
        </h1>

        <p className="mb-6 text-sm leading-relaxed text-[#8A7E73]">
          An unexpected error occurred while loading the application. This
          incident has been captured for review.
        </p>

        {/* Digest pill — only shown when present */}
        {error.digest && (
          <div className="mb-6 rounded-lg border border-[#E5E0D8] bg-[#FDFBF7] px-4 py-3">
            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#8A7E73]">
              Error ID
            </p>
            <p className="font-mono text-xs text-[#2D241C]">{error.digest}</p>
          </div>
        )}

        {/* CTA */}
        <button
          type="button"
          onClick={reset}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C36B4F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#A8573D] active:scale-[0.98]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </button>
      </div>

      {/* Footer hint */}
      <p className="mt-6 text-xs text-[#8A7E73]">
        If this keeps happening, contact{" "}
        <a
          href="mailto:support@sienna.ai"
          className="underline underline-offset-2 hover:text-[#C36B4F]"
        >
          support@sienna.ai
        </a>
      </p>
    </div>
  );
}
