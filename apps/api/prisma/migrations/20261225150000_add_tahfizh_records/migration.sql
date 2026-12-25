CREATE TYPE "TahfizhKind" AS ENUM ('TAHSIN', 'ZIYADAH', 'MUROJAAH_BAID', 'MUROJAAH_QARIB');
CREATE TYPE "TahfizhGrade" AS ENUM ('JAYYID', 'MUMTAZ');
CREATE TABLE "tahfizh_records" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "recorded_by_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "kind" "TahfizhKind" NOT NULL,
    "grade" "TahfizhGrade" NOT NULL,
    "volume" TEXT,
    "page_from" INTEGER,
    "page_to" INTEGER,
    "block_from" INTEGER,
    "block_to" INTEGER,
    "start_block" INTEGER,
    "end_block" INTEGER,
    "surah" TEXT,
    "ayah_from" INTEGER,
    "ayah_to" INTEGER,
    "note" TEXT,
    "voided_at" TIMESTAMPTZ(3),
    "void_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tahfizh_records_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "tahfizh_records_school_id_date_idx" ON "tahfizh_records"("school_id", "date");
CREATE INDEX "tahfizh_records_school_id_student_id_kind_grade_idx" ON "tahfizh_records"("school_id","student_id","kind","grade");
ALTER TABLE "tahfizh_records" ADD CONSTRAINT "tahfizh_records_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_records" ADD CONSTRAINT "tahfizh_records_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_records" ADD CONSTRAINT "tahfizh_records_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
