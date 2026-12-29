CREATE TYPE "StudentPermitType" AS ENUM ('PULANG','KELUAR','SAKIT','KELUARGA','OTHER');
CREATE TYPE "StudentPermitStatus" AS ENUM ('PENDING','APPROVED','REJECTED','COMPLETED','CANCELLED');
CREATE TABLE "student_permits" (
  "id" UUID NOT NULL PRIMARY KEY,
  "school_id" UUID NOT NULL REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "student_id" UUID NOT NULL REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "type" "StudentPermitType" NOT NULL,
  "status" "StudentPermitStatus" NOT NULL DEFAULT 'PENDING',
  "reason" TEXT NOT NULL, "destination" TEXT, "off_campus" BOOLEAN NOT NULL DEFAULT true,
  "start_date" TIMESTAMPTZ(3) NOT NULL, "end_date" TIMESTAMPTZ(3) NOT NULL,
  "code" TEXT NOT NULL, "source" TEXT NOT NULL,
  "created_by_id" UUID, "student_account_id" UUID, "decided_by_id" UUID, "decided_at" TIMESTAMPTZ(3),
  "rejection_note" TEXT, "departed_at" TIMESTAMPTZ(3), "returned_at" TIMESTAMPTZ(3), "completed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "student_permits_date_check" CHECK ("end_date" > "start_date"),
  CONSTRAINT "student_permits_return_check" CHECK ("returned_at" IS NULL OR ("departed_at" IS NOT NULL AND "returned_at" >= "departed_at"))
);
CREATE UNIQUE INDEX "student_permits_code_key" ON "student_permits"("code");
CREATE INDEX "student_permits_school_id_status_end_date_idx" ON "student_permits"("school_id","status","end_date");
CREATE INDEX "student_permits_school_id_student_id_start_date_idx" ON "student_permits"("school_id","student_id","start_date");
