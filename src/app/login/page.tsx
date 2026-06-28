"use client";

import { useState } from "react";
import { Lock, Loader2, Mail, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── TEMPORARY DIAGNOSTIC – remove once verified ──────────────────────────
  // Open browser DevTools → Console tab, then visit /login.
  // You should see the URL printed below. Copy it and compare it to the
  // "Project URL" shown in your Supabase Dashboard → Settings → API.
  console.log(
    "%c[Sienna Debug] Active Supabase URL →",
    "color:#C36B4F;font-weight:bold",
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "⚠️  UNDEFINED – variable not loaded"
  );
  // ─────────────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDFBF7] px-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1615]">
            Access the Sienna Vault
          </h1>
          <p className="mt-2 text-sm text-[#8A7E73]">
            Secure API management for engineering teams.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#F5C6BC] bg-[#FEF2F0] px-4 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#C34F4F]" />
            <p className="text-sm text-[#C34F4F]">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7E73]" />
              <input
                id="email"
                type="email"
                placeholder="you@agency.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E5E0D8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#1C1615] placeholder:text-[#8A7E73] transition-all duration-200 outline-none focus:ring-1 focus:ring-[#C36B4F] focus:border-[#C36B4F]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-[#1C1615]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7E73]" />
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E5E0D8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#1C1615] placeholder:text-[#8A7E73] transition-all duration-200 outline-none focus:ring-1 focus:ring-[#C36B4F] focus:border-[#C36B4F]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C36B4F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#A8573D] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              "Sign In"
            )}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E0D8]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#FDFBF7] px-2 text-[#8A7E73]">or</span>
            </div>
          </div>

          <button
            type="button"
            className="w-full rounded-lg border border-[#E5E0D8] bg-white py-2.5 text-sm font-medium text-[#1C1615] transition-colors hover:bg-[#F5F2EB]"
          >
            Continue with GitHub / SSO
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="text-sm text-[#8A7E73] transition-colors hover:text-[#1C1615]"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
