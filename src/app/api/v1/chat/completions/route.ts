import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";

// ─── Service-Role Supabase Client ─────────────────────────────────────────────
//
// The gateway runs outside of any user session — there are no cookies and no
// auth.uid(). We use the service-role key so we can:
//
//   1. Look up virtual_keys by hash without being filtered by RLS.
//   2. Read the agencies table to retrieve the agency-specific Groq API key.
//   3. Insert billing_records after the call completes.
//
// SECURITY: This client and its key must NEVER reach the browser.
//           This file is a Next.js Route Handler — it executes only on the
//           server. The service-role key is intentionally NOT prefixed with
//           NEXT_PUBLIC_ so Next.js will never bundle it into client code.

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !svcKey) {
    throw new Error(
      "[gateway] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  return createServiceClient(url, svcKey, {
    auth: {
      // No user session — authenticate via the service-role JWT alone.
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// ─── Cost Calculation ─────────────────────────────────────────────────────────
// Mock rate: $0.0001 per 1 000 tokens.
// Swap this for a per-model lookup table when multi-model support is added.

const COST_PER_1K_TOKENS = 0.0001;

function calculateCost(totalTokens: number): number {
  return (totalTokens / 1_000) * COST_PER_1K_TOKENS;
}

// ─── Watchdog Alert Helper ────────────────────────────────────────────────────
// Inserts a single row into watchdog_alerts using the service-role client.
// Always resolves (never throws) so callers can fire-and-forget safely.
// The service-role client bypasses RLS so this works in all environments.

async function insertWatchdogAlert(
  supabase: ReturnType<typeof getServiceClient>,
  alert: {
    provider: string;
    severity: "info" | "warning" | "critical";
    message: string;
    agency_id?: string | null;
  }
): Promise<void> {
  const { error } = await supabase.from("watchdog_alerts").insert(alert);
  if (error) {
    console.error("[watchdog] alert insert failed:", error.message, error.code);
  } else {
    console.log(`[watchdog] alert inserted — ${alert.severity}: ${alert.message.slice(0, 80)}`);
  }
}

// ─── Groq upstream endpoint ───────────────────────────────────────────────────
// Groq's API is fully OpenAI-compatible — no request transformation needed.

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  // ── Step 1: Extract the Bearer token (Sienna Virtual Key) ─────────────────
  const authHeader = req.headers.get("authorization") ?? "";

  if (!authHeader.startsWith("Bearer ")) {
    return NextResponse.json(
      {
        error:
          "Missing or malformed Authorization header. " +
          "Expected: Authorization: Bearer <sienna-virtual-key>",
      },
      { status: 401 }
    );
  }

  const virtualKey = authHeader.slice(7).trim(); // strip "Bearer "

  if (!virtualKey) {
    return NextResponse.json(
      { error: "Authorization header contains an empty token." },
      { status: 401 }
    );
  }

  // ── Step 2a: Hash the virtual key ─────────────────────────────────────────
  // We store only a SHA-256 hash — the raw secret is never persisted.
  // This mirrors the hash written by keys/actions.ts generateKey().
  const keyHash = createHash("sha256").update(virtualKey).digest("hex");

  const supabase = getServiceClient();

  // ── Step 2b: Validate the virtual key & retrieve agency context ────────────
  // Select agency_id directly from virtual_keys — it was backfilled by the
  // enable_rls.sql migration (Step 2a of that script joins through profiles).
  const { data: keyRow, error: keyError } = await supabase
    .from("virtual_keys")
    .select("id, user_id, agency_id, project_tag, revoked_at")
    .eq("key_hash", keyHash)
    .single(); // returns PGRST116 when no row is found

  if (keyError || !keyRow) {
    // Deliberately vague — don't hint whether the key exists at all.
    return NextResponse.json(
      { error: "Invalid API key. The provided virtual key does not exist." },
      { status: 401 }
    );
  }

  if (keyRow.revoked_at !== null) {
    return NextResponse.json(
      {
        error:
          `This virtual key was revoked on ` +
          `${new Date(keyRow.revoked_at).toISOString()}. ` +
          `Generate a new key in the Sienna dashboard.`,
      },
      { status: 403 }
    );
  }

  // ── Step 2c: Fetch the agency's Groq API key from the agencies table ───────
  // The agencies table stores each agency's own provider credentials in the
  // groq_api_key column. This allows each agency to use their own Groq quota.
  //
  // Fallback chain:
  //   1. agencies.groq_api_key  (per-agency key — preferred)
  //   2. GROQ_API_KEY env var   (platform default / dev override)
  //   3. Groq_API_KEY env var   (legacy casing in .env.local)
  let providerApiKey: string | null = null;

  if (keyRow.agency_id) {
    const { data: agencyRow, error: agencyError } = await supabase
      .from("agencies")
      .select("groq_api_key")
      .eq("id", keyRow.agency_id)
      .single();

    if (agencyError && agencyError.code !== "PGRST116") {
      // Log unexpected DB errors but allow the env-var fallback below.
      console.error("[gateway] agencies lookup error:", agencyError.message);
    }

    providerApiKey = agencyRow?.groq_api_key ?? null;
  }

  // Fall back to the platform-level env var when the agency has not yet
  // stored their own key (e.g. during initial onboarding).
  if (!providerApiKey) {
    providerApiKey =
      process.env.GROQ_API_KEY ?? process.env.Groq_API_KEY ?? null;
  }

  if (!providerApiKey) {
    console.error(
      "[gateway] No provider API key: agency has none set and GROQ_API_KEY env var is missing."
    );
    return NextResponse.json(
      {
        error:
          "Gateway configuration error: no provider API key available. " +
          "Contact your agency administrator.",
      },
      { status: 503 }
    );
  }

  // ── Step 3: Developer budget check ────────────────────────────────────────
  // Fetch the developer's profile for their budget_limit.
  // A null budget_limit means unlimited spend — the check is skipped entirely.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, budget_limit")
    .eq("id", keyRow.user_id)
    .single();

  if (profileError && profileError.code !== "PGRST116") {
    // PGRST116 = row not found → treat as unlimited (no budget set).
    // Any other error is unexpected — log it but don't block the API call.
    console.error("[gateway] profiles lookup error:", profileError.message);
  }

  if (profile?.budget_limit != null) {
    // Sum all prior billing_records for this user to compute actual spend.
    const { data: spendRows, error: spendError } = await supabase
      .from("billing_records")
      .select("total_cost_usd")
      .eq("user_id", keyRow.user_id);

    if (spendError) {
      console.error("[gateway] spend aggregate error:", spendError.message);
    }

    const totalSpent = (spendRows ?? []).reduce(
      (sum, row) => sum + (row.total_cost_usd ?? 0),
      0
    );
    const pct = totalSpent / profile.budget_limit;

    // ── Watchdog Trigger 1: 90% budget warning ─────────────────────────────
    // Fires once per 24 hours per user (dedup prevents alert spam on every
    // request once a user crosses 90%).
    if (pct >= 0.9 && pct < 1.0) {
      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1_000).toISOString();

      // Check if we already alerted this agency in the last 24 hours.
      const { data: recentWarn } = await supabase
        .from("watchdog_alerts")
        .select("id")
        .eq("provider", "Sienna")
        .ilike("message", `%budget_warning%${keyRow.user_id}%`)
        .gte("created_at", since24h)
        .limit(1)
        .maybeSingle();

      if (!recentWarn) {
        // Fire-and-forget — warning must never block the actual API request.
        void insertWatchdogAlert(supabase, {
          provider: "Sienna",
          severity: "warning",
          message:
            `budget_warning: Developer ${keyRow.user_id} has reached ` +
            `${(pct * 100).toFixed(0)}% of their ` +
            `$${profile.budget_limit.toFixed(2)} allocation ` +
            `(spent: $${totalSpent.toFixed(4)}).`,
          agency_id: keyRow.agency_id ?? null,
        });
      }
    }

    // ── Watchdog Trigger 2: budget exhausted — kill switch ─────────────────
    // Awaited so the alert is guaranteed to land before the 402 is returned.
    if (pct >= 1.0) {
      await insertWatchdogAlert(supabase, {
        provider: "Sienna",
        severity: "critical",
        message:
          `budget_exceeded: Developer ${keyRow.user_id} was blocked. ` +
          `Budget limit of $${profile.budget_limit.toFixed(2)} reached ` +
          `(spent: $${totalSpent.toFixed(4)}).`,
        agency_id: keyRow.agency_id ?? null,
      });

      return NextResponse.json(
        {
          error: "Budget limit exceeded.",
          detail:
            `You have spent $${totalSpent.toFixed(4)} of your ` +
            `$${profile.budget_limit.toFixed(2)} budget. ` +
            `Increase your limit in the Sienna dashboard or contact your agency admin.`,
        },
        { status: 402 } // 402 Payment Required
      );
    }
  }

  // ── Step 4: Parse & validate the request body ─────────────────────────────
  // We pass the body verbatim — Groq's API is OpenAI-compatible so no
  // transformation is required.
  let requestBody: unknown;
  try {
    requestBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body." },
      { status: 400 }
    );
  }

  // ── Step 4 (cont.): Proxy the request to Groq ─────────────────────────────
  // Swap the Sienna virtual key for the real provider key and forward.
  let groqResponse: Response;
  try {
    groqResponse = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${providerApiKey}`,
        // Forward any OpenAI-Beta header the client sent (e.g. for previews).
        ...(req.headers.get("openai-beta")
          ? { "OpenAI-Beta": req.headers.get("openai-beta")! }
          : {}),
      },
      body: JSON.stringify(requestBody),
      // Hard 30-second timeout — prevents the gateway from hanging if Groq
      // is slow or unreachable.
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    const message = isTimeout
      ? "Groq request timed out after 30 seconds."
      : "Failed to reach Groq. The upstream provider may be down or unreachable.";

    console.error("[gateway] upstream fetch error:", err);
    return NextResponse.json({ error: message }, { status: 504 });
  }

  // ── Step 5: Handle non-2xx responses from Groq ────────────────────────────
  // Parse and forward Groq's structured error body transparently so the client
  // receives the same error format they would get calling Groq directly.
  if (!groqResponse.ok) {
    const httpStatus = groqResponse.status;

    // ── Watchdog Trigger 3: Provider error trapping ────────────────────────
    // 401 = the agency's Groq API key is invalid or revoked.
    // 5xx = Groq is experiencing a server-side outage or error.
    // Other 4xx (e.g. 400 bad request) are the caller's fault — not alerted.
    if (httpStatus === 401 || httpStatus >= 500) {
      void insertWatchdogAlert(supabase, {
        provider: "Groq",
        severity: "critical",
        message:
          `provider_error: Groq returned HTTP ${httpStatus}. ` +
          (httpStatus === 401
            ? "Invalid provider API key — check agencies.groq_api_key."
            : `Upstream server error or outage (${httpStatus}).`),
        agency_id: keyRow.agency_id ?? null,
      });
    }

    let upstreamError: unknown;
    try {
      upstreamError = await groqResponse.json();
    } catch {
      upstreamError = {
        error: `Groq returned a non-JSON error response (HTTP ${httpStatus}).`,
      };
    }

    console.error(`[gateway] Groq error ${httpStatus}:`, upstreamError);

    return NextResponse.json(upstreamError, { status: httpStatus });
  }

  // ── Step 6: Parse the successful Groq response ────────────────────────────
  let groqJson: {
    usage?: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
    };
    [key: string]: unknown;
  };

  try {
    groqJson = await groqResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Failed to parse Groq response body." },
      { status: 502 }
    );
  }

  // ── Step 7: Async billing write (fire-and-forget) ─────────────────────────
  // We do NOT await this — the Groq response is returned to the client
  // immediately. Billing failures are logged but must NEVER cause the API
  // call itself to fail for the developer.
  //
  // The supabase client here is the SERVICE ROLE client (getServiceClient()),
  // which carries the SUPABASE_SERVICE_ROLE_KEY JWT. Supabase grants the
  // service_role BYPASSRLS privilege, so it skips all RLS policies even when
  // FORCE ROW LEVEL SECURITY is set on the table.
  void (async () => {
    try {
      const totalTokens = groqJson.usage?.total_tokens ?? 0;
      const promptTokens = groqJson.usage?.prompt_tokens ?? 0;
      const totalCost = calculateCost(totalTokens);
      const now = new Date().toISOString();

      // Log the exact payload before inserting so column mismatches are visible.
      const billingPayload = {
        user_id:        keyRow.user_id,
        agency_id:      keyRow.agency_id ?? null,
        // client_id is NOT NULL in billing_records. virtual_keys stores the
        // owner as user_id — that same UUID is the client making the request.
        client_id:      keyRow.user_id,
        project_tag:    keyRow.project_tag,
        prompt_count:   promptTokens,
        cached_hits:    0,
        total_cost_usd: totalCost,
        period_start:   now,
        period_end:     now,
      };
      console.log("[gateway] billing_records payload:", billingPayload);

      // agency_id is already on the virtual_keys row (backfilled by the
      // enable_rls.sql migration). No extra join to profiles is needed.
      const { data: billingData, error: billingError } = await supabase
        .from("billing_records")
        .insert(billingPayload)
        .select(); // .select() forces PostgREST to return the inserted row
                   // (without it, a silent RLS block returns no data AND no error)

      if (billingError) {
        // Dump the FULL error object — code, message, details, and hint —
        // so we can identify the exact Postgres / RLS violation in the terminal.
        console.error("DATABASE_LOG_FAILURE:", {
          code:    billingError.code,
          message: billingError.message,
          details: billingError.details,
          hint:    billingError.hint,
        });
      } else {
        console.log(
          `[gateway] billed ${totalTokens} tokens ($${totalCost.toFixed(6)}) ` +
            `for virtual key ${keyRow.id} / project "${keyRow.project_tag}".` +
            ` Inserted row id: ${billingData?.[0]?.id ?? "unknown"}`
        );
      }
    } catch (err) {
      // Catches JS-level exceptions (network, JSON parse, etc.) separate from
      // Supabase/Postgres errors which are returned in the `error` field above.
      console.error("DATABASE_LOG_FAILURE (exception):", err);
    }
  })();

  // ── Step 8: Return the Groq response to the caller ────────────────────────
  // The client receives a response identical to calling Groq directly.
  return NextResponse.json(groqJson, {
    status: 200,
    headers: {
      // Propagate Groq's rate-limit headers so clients can implement back-off.
      ...(groqResponse.headers.get("x-ratelimit-limit-requests")
        ? {
            "x-ratelimit-limit-requests": groqResponse.headers.get(
              "x-ratelimit-limit-requests"
            )!,
            "x-ratelimit-remaining-requests":
              groqResponse.headers.get("x-ratelimit-remaining-requests") ?? "0",
            "x-ratelimit-reset-requests":
              groqResponse.headers.get("x-ratelimit-reset-requests") ?? "",
            // Groq also exposes token-level rate limits
            "x-ratelimit-limit-tokens":
              groqResponse.headers.get("x-ratelimit-limit-tokens") ?? "",
            "x-ratelimit-remaining-tokens":
              groqResponse.headers.get("x-ratelimit-remaining-tokens") ?? "",
          }
        : {}),
      // Sienna gateway identification headers for client-side debugging.
      "x-sienna-gateway": "1.0",
      "x-sienna-project": keyRow.project_tag ?? "unknown",
    },
  });
}

// ─── Reject unsupported HTTP methods ─────────────────────────────────────────

export async function GET() {
  return NextResponse.json(
    {
      error: "Method Not Allowed. This endpoint only accepts POST requests.",
      docs: "https://docs.sienna.ai/gateway/chat-completions",
    },
    {
      status: 405,
      headers: { Allow: "POST" },
    }
  );
}
