-- ============================================================
-- Sienna – Re-enable Row Level Security (Multi-Tenant)
-- Target tables: virtual_keys, billing_records, watchdog_alerts
-- Confirmed schema (from Table Editor screenshot):
--   agencies, billing_records, budgets, developers,
--   profiles, usage_logs, virtual_keys, watchdog_alerts
-- ============================================================
--
-- BUGS FIXED vs. v1:
--   [BUG 1] Function was placed in auth schema (Supabase-reserved).
--           Moved to public schema as get_current_agency_id().
--   [BUG 2] Existing rows would have agency_id = NULL after ALTER TABLE.
--           NULL = <any value> is always FALSE in SQL → every user
--           would see zero rows. Added backfill UPDATE statements.
--   [BUG 3] virtual_keys already has user_id, so its backfill can
--           JOIN profiles to derive agency_id correctly.
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- STEP 0 — Ensure agency_id column exists on profiles
--          The agencies table is confirmed in your schema.
--          Safe no-op if the column is already there.
-- ────────────────────────────────────────────────────────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS agency_id UUID
    REFERENCES public.agencies (id) ON DELETE SET NULL;


-- ────────────────────────────────────────────────────────────
-- STEP 1 — Add agency_id to the three target tables
--
-- All columns are nullable so ALTER TABLE succeeds even when
-- the table already contains rows. The backfill in Step 2
-- populates them before RLS is switched on in Step 4.
-- ────────────────────────────────────────────────────────────

ALTER TABLE public.virtual_keys
  ADD COLUMN IF NOT EXISTS agency_id UUID
    REFERENCES public.agencies (id) ON DELETE CASCADE;

ALTER TABLE public.billing_records
  ADD COLUMN IF NOT EXISTS agency_id UUID
    REFERENCES public.agencies (id) ON DELETE CASCADE;

ALTER TABLE public.watchdog_alerts
  ADD COLUMN IF NOT EXISTS agency_id UUID
    REFERENCES public.agencies (id) ON DELETE CASCADE;


-- ────────────────────────────────────────────────────────────
-- STEP 2 — Backfill agency_id on existing rows  ← NEW (Bug 2 fix)
--
-- CRITICAL: Must run BEFORE enabling RLS.
-- Rows with agency_id = NULL will be invisible to ALL users
-- once RLS is active (NULL = <uuid> evaluates to NULL, not TRUE).
--
-- virtual_keys: derive agency_id from profiles via user_id
-- billing_records / watchdog_alerts: no existing ownership column.
--   → Two options shown; pick the one that matches your data.
-- ────────────────────────────────────────────────────────────

-- 2a. virtual_keys — join through profiles using existing user_id
UPDATE public.virtual_keys vk
SET    agency_id = p.agency_id
FROM   public.profiles p
WHERE  vk.user_id   = p.id
  AND  vk.agency_id IS NULL;   -- only touch un-backfilled rows

-- 2b. billing_records — if you have a user/owner identifier column
--     substitute the correct column name for <your_owner_col>
--     e.g. if billing_records.user_id exists:
-- UPDATE public.billing_records br
-- SET    agency_id = p.agency_id
-- FROM   public.profiles p
-- WHERE  br.<your_owner_col> = p.id
--   AND  br.agency_id IS NULL;
--
-- If billing_records has no user identifier, assign all existing
-- rows to a single known agency_id (e.g. your own agency):
-- UPDATE public.billing_records
-- SET    agency_id = '<your-agency-uuid-here>'
-- WHERE  agency_id IS NULL;

-- 2c. watchdog_alerts — typically system-generated with no user owner.
--     Assign all existing alerts to your agency:
-- UPDATE public.watchdog_alerts
-- SET    agency_id = '<your-agency-uuid-here>'
-- WHERE  agency_id IS NULL;

-- ── Safety check: confirm no NULL stragglers remain ──
-- Run this before Step 4 and verify all counts are 0.
SELECT 'virtual_keys'     AS tbl, COUNT(*) AS null_agency_id_rows FROM public.virtual_keys     WHERE agency_id IS NULL
UNION ALL
SELECT 'billing_records'  AS tbl, COUNT(*) AS null_agency_id_rows FROM public.billing_records  WHERE agency_id IS NULL
UNION ALL
SELECT 'watchdog_alerts'  AS tbl, COUNT(*) AS null_agency_id_rows FROM public.watchdog_alerts  WHERE agency_id IS NULL;


-- ────────────────────────────────────────────────────────────
-- STEP 3 — SECURITY DEFINER helper  ← FIXED (Bug 1 fix)
--
-- WRONG (v1): auth.current_agency_id()
--   The auth schema is owned by Supabase's GoTrue system.
--   Creating objects there will fail with a permission error.
--
-- CORRECT: public.get_current_agency_id()
--
-- Why SECURITY DEFINER?
--   The function looks up profiles which already has RLS enabled.
--   Without SECURITY DEFINER the lookup runs as the calling user
--   and is filtered by profiles RLS, returning NULL if no policy
--   permits the read — causing all downstream policies to fail.
--   SECURITY DEFINER runs as the function owner (postgres),
--   bypassing RLS on profiles safely.
--
-- SET search_path pins the path to prevent search-path hijacking.
-- ────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_current_agency_id()
  RETURNS UUID
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT agency_id
  FROM   public.profiles
  WHERE  id = auth.uid()
  LIMIT  1;
$$;

-- Grant only to authenticated users; revoke from anon and public.
REVOKE ALL    ON FUNCTION public.get_current_agency_id() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.get_current_agency_id() TO authenticated;


-- ────────────────────────────────────────────────────────────
-- STEP 4 — Enable RLS on the three target tables
--          Run AFTER the backfill in Step 2 is verified.
-- ────────────────────────────────────────────────────────────

ALTER TABLE public.virtual_keys     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_records  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchdog_alerts  ENABLE ROW LEVEL SECURITY;

-- FORCE ensures even the table-owner role (postgres/supabase)
-- is subject to the policies. Prevents accidental bypass during
-- migrations and admin queries run from the dashboard.
ALTER TABLE public.virtual_keys     FORCE ROW LEVEL SECURITY;
ALTER TABLE public.billing_records  FORCE ROW LEVEL SECURITY;
ALTER TABLE public.watchdog_alerts  FORCE ROW LEVEL SECURITY;


-- ────────────────────────────────────────────────────────────
-- STEP 5 — Drop all existing policies (idempotent clean slate)
-- ────────────────────────────────────────────────────────────

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM   pg_policies
    WHERE  schemaname = 'public'
      AND  tablename IN ('virtual_keys', 'billing_records', 'watchdog_alerts')
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON public.%I',
      pol.policyname,
      pol.tablename
    );
  END LOOP;
END;
$$;


-- ────────────────────────────────────────────────────────────
-- STEP 6 — Policies: virtual_keys
-- ────────────────────────────────────────────────────────────

CREATE POLICY "vk: agency members can read"
  ON public.virtual_keys
  FOR SELECT
  TO authenticated
  USING (agency_id = public.get_current_agency_id());

CREATE POLICY "vk: agency members can insert"
  ON public.virtual_keys
  FOR INSERT
  TO authenticated
  WITH CHECK (agency_id = public.get_current_agency_id());

-- USING filters which rows the UPDATE can target.
-- WITH CHECK validates the new row values after the update.
-- Both must be true → prevents reassigning a key to another agency.
CREATE POLICY "vk: agency members can update"
  ON public.virtual_keys
  FOR UPDATE
  TO authenticated
  USING     (agency_id = public.get_current_agency_id())
  WITH CHECK (agency_id = public.get_current_agency_id());


-- ────────────────────────────────────────────────────────────
-- STEP 7 — Policies: billing_records
-- ────────────────────────────────────────────────────────────

CREATE POLICY "br: agency members can read"
  ON public.billing_records
  FOR SELECT
  TO authenticated
  USING (agency_id = public.get_current_agency_id());

CREATE POLICY "br: agency members can insert"
  ON public.billing_records
  FOR INSERT
  TO authenticated
  WITH CHECK (agency_id = public.get_current_agency_id());

CREATE POLICY "br: agency members can update"
  ON public.billing_records
  FOR UPDATE
  TO authenticated
  USING     (agency_id = public.get_current_agency_id())
  WITH CHECK (agency_id = public.get_current_agency_id());


-- ────────────────────────────────────────────────────────────
-- STEP 8 — Policies: watchdog_alerts
-- ────────────────────────────────────────────────────────────

CREATE POLICY "wa: agency members can read"
  ON public.watchdog_alerts
  FOR SELECT
  TO authenticated
  USING (agency_id = public.get_current_agency_id());

CREATE POLICY "wa: agency members can insert"
  ON public.watchdog_alerts
  FOR INSERT
  TO authenticated
  WITH CHECK (agency_id = public.get_current_agency_id());

-- UPDATE allows resolving an alert (setting resolved_at) without
-- being able to move it to a different agency.
CREATE POLICY "wa: agency members can update"
  ON public.watchdog_alerts
  FOR UPDATE
  TO authenticated
  USING     (agency_id = public.get_current_agency_id())
  WITH CHECK (agency_id = public.get_current_agency_id());


-- ────────────────────────────────────────────────────────────
-- STEP 9 — Performance indexes on agency_id
--          Without these, every RLS evaluation is a full scan.
-- ────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_virtual_keys_agency_id
  ON public.virtual_keys (agency_id);

CREATE INDEX IF NOT EXISTS idx_billing_records_agency_id
  ON public.billing_records (agency_id);

CREATE INDEX IF NOT EXISTS idx_watchdog_alerts_agency_id
  ON public.watchdog_alerts (agency_id);


-- ────────────────────────────────────────────────────────────
-- STEP 10 — Verification: confirm all 9 policies exist
-- ────────────────────────────────────────────────────────────

SELECT
  tablename,
  policyname,
  cmd        AS "operation",
  roles,
  qual       AS "using_expr",
  with_check AS "with_check_expr"
FROM   pg_policies
WHERE  schemaname = 'public'
  AND  tablename  IN ('virtual_keys', 'billing_records', 'watchdog_alerts')
ORDER BY tablename, cmd;
