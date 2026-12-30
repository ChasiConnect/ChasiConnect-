-- One-time migration-history baseline for an existing CashiConnect database
-- whose current schema already contains the email-auth and project-land fields.
-- Do not use this on a new/empty database. It does not alter business tables.
BEGIN;

DO $$
DECLARE
  migration_history_has_rows boolean;
BEGIN
  IF to_regclass('public.users') IS NULL
     OR to_regclass('public.farming_projects') IS NULL
     OR to_regclass('public.roles') IS NULL
     OR to_regclass('public.activity_log') IS NULL
     OR to_regclass('public.audit_logs') IS NULL
     OR to_regclass('public.farmer_profiles') IS NULL
     OR to_regclass('public.harvests') IS NULL
     OR to_regclass('public.project_updates') IS NULL
     OR to_regclass('public.investment_transactions') IS NULL
     OR to_regclass('public.investments') IS NULL
     OR to_regclass('public.investment_returns') IS NULL
     OR to_regclass('public.reports') IS NULL
     OR to_regclass('public.investor_profiles') IS NULL
     OR to_regclass('public.landowner_profiles') IS NULL
     OR to_regclass('public.land_images') IS NULL
     OR to_regclass('public.lands') IS NULL
     OR to_regclass('public.hiring_requests') IS NULL THEN
    RAISE EXCEPTION 'Existing CashiConnect tables are missing; use normal TypeORM migrations instead';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'email_verified'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'reset_password_token_hash'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'farming_projects' AND column_name = 'land_id'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'farming_projects' AND column_name = 'approved_by'
  ) THEN
    RAISE EXCEPTION 'Schema is not at the current baseline; inspect it before recording migration history';
  END IF;

  IF to_regclass('public.migrations') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.migrations)' INTO migration_history_has_rows;
    IF migration_history_has_rows THEN
      RAISE EXCEPTION 'Migration history already has rows; do not baseline this database';
    END IF;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "migrations" (
  "id" SERIAL NOT NULL PRIMARY KEY,
  "timestamp" bigint NOT NULL,
  "name" character varying NOT NULL
);

INSERT INTO "migrations" ("timestamp", "name")
SELECT 1796964771550, 'InitialSchema1796964771550'
WHERE NOT EXISTS (SELECT 1 FROM "migrations" WHERE "timestamp" = 1796964771550);

COMMIT;
