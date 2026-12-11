ALTER TYPE "application_status" ADD VALUE IF NOT EXISTS 'graduate_review' BEFORE 'committee_review';--> statement-breakpoint
ALTER TYPE "application_status" ADD VALUE IF NOT EXISTS 'selection_review' BEFORE 'accepted';
