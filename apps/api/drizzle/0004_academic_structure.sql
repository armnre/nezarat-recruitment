CREATE TABLE IF NOT EXISTS "programs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE restrict,
  "department_id" uuid NOT NULL REFERENCES "departments"("id"),
  "name" text NOT NULL,
  "degree" text NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "programs_tenant_dept" ON "programs" ("tenant_id","department_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "org_units" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE restrict,
  "parent_id" uuid REFERENCES "org_units"("id"),
  "name" text NOT NULL,
  "kind" text DEFAULT 'unit' NOT NULL,
  "faculty_id" uuid REFERENCES "faculties"("id"),
  "department_id" uuid REFERENCES "departments"("id"),
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "org_units_tenant_parent" ON "org_units" ("tenant_id","parent_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "staff_scopes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE restrict,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "role_key" text NOT NULL,
  "faculty_id" uuid REFERENCES "faculties"("id"),
  "department_id" uuid REFERENCES "departments"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "staff_scopes_user" ON "staff_scopes" ("tenant_id","user_id");--> statement-breakpoint
ALTER TABLE "calls" ADD COLUMN IF NOT EXISTS "program_id" uuid REFERENCES "programs"("id");
