-- Existing reports remain drafts until explicitly published.
ALTER TABLE "tahfizh_semester_grades"
  ADD COLUMN "published_at" TIMESTAMPTZ(3),
  ADD COLUMN "publication_settings" JSONB;
