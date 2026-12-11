ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "interview_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "interview_location" text;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "appeals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE restrict,
  "application_id" uuid NOT NULL REFERENCES "applications"("id") ON DELETE cascade,
  "applicant_id" uuid NOT NULL REFERENCES "users"("id"),
  "body" text NOT NULL,
  "status" text DEFAULT 'open' NOT NULL,
  "response" text,
  "responded_by" uuid REFERENCES "users"("id"),
  "responded_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "appeals_application_uniq" ON "appeals" ("application_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "appeals_tenant_status" ON "appeals" ("tenant_id","status");
