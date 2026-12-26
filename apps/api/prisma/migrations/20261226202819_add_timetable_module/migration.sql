-- CreateEnum
CREATE TYPE "TimetableStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- DropIndex
DROP INDEX "idx_attendance_records_day_status";

-- DropIndex
DROP INDEX "idx_audit_logs_school_created_desc";

-- DropIndex
DROP INDEX "idx_audit_logs_school_entity";

-- DropIndex
DROP INDEX "idx_cbt_attempts_exam_submitted";

-- DropIndex
DROP INDEX "idx_cbt_exams_classroom_ids_gin";

-- DropIndex
DROP INDEX "idx_enrollments_school_student_status_start";

-- DropIndex
DROP INDEX "idx_invoice_items_school_period";

-- DropIndex
DROP INDEX "idx_invoices_number_trgm";

-- DropIndex
DROP INDEX "idx_payments_school_paid_at";

-- DropIndex
DROP INDEX "idx_students_name_trgm";

-- DropIndex
DROP INDEX "idx_students_nis_trgm";

-- DropIndex
DROP INDEX "idx_students_nisn_trgm";

-- DropIndex
DROP INDEX "idx_students_school_created";

-- DropIndex
DROP INDEX "idx_teachers_name_trgm";

-- AlterTable
ALTER TABLE "platform_settings" ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "timetable_plans" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "term_id" UUID,
    "name" TEXT NOT NULL DEFAULT 'Jadwal Pelajaran Utama',
    "status" "TimetableStatus" NOT NULL DEFAULT 'DRAFT',
    "day_pattern" TEXT NOT NULL DEFAULT 'MON_FRI',
    "days_config_json" JSONB NOT NULL,
    "start_time" TEXT NOT NULL DEFAULT '07:00',
    "period_duration" INTEGER NOT NULL DEFAULT 45,
    "break_duration" INTEGER NOT NULL DEFAULT 15,
    "break_after_periods" INTEGER[] DEFAULT ARRAY[4, 6]::INTEGER[],
    "rules_json" JSONB NOT NULL,
    "school_blocks_json" JSONB NOT NULL DEFAULT '[]',
    "teacher_time_off_json" JSONB NOT NULL DEFAULT '{}',
    "teacher_max_periods_json" JSONB NOT NULL DEFAULT '{}',
    "teacher_codes_json" JSONB NOT NULL DEFAULT '{}',
    "subject_colors_json" JSONB NOT NULL DEFAULT '{}',
    "classroom_campus_json" JSONB NOT NULL DEFAULT '{}',
    "signature_json" JSONB NOT NULL DEFAULT '{}',
    "published_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timetable_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_campuses" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timetable_campuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_rooms" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "campus_id" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timetable_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_lessons" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "classroom_ids" UUID[],
    "count" INTEGER NOT NULL DEFAULT 1,
    "length" INTEGER NOT NULL DEFAULT 2,
    "room_id" UUID,
    "moving_group" TEXT,
    "fixed_day" INTEGER,
    "fixed_period" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timetable_lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_slots" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "card_index" INTEGER NOT NULL DEFAULT 0,
    "day" INTEGER NOT NULL,
    "start_period" INTEGER NOT NULL,
    "length" INTEGER NOT NULL,
    "room_id" UUID,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timetable_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "timetable_plans_school_id_status_idx" ON "timetable_plans"("school_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_plans_school_id_academic_year_id_term_id_key" ON "timetable_plans"("school_id", "academic_year_id", "term_id");

-- CreateIndex
CREATE INDEX "timetable_campuses_school_id_plan_id_idx" ON "timetable_campuses"("school_id", "plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_campuses_plan_id_code_key" ON "timetable_campuses"("plan_id", "code");

-- CreateIndex
CREATE INDEX "timetable_rooms_school_id_plan_id_idx" ON "timetable_rooms"("school_id", "plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_rooms_plan_id_code_key" ON "timetable_rooms"("plan_id", "code");

-- CreateIndex
CREATE INDEX "timetable_lessons_school_id_plan_id_idx" ON "timetable_lessons"("school_id", "plan_id");

-- CreateIndex
CREATE INDEX "timetable_lessons_plan_id_teacher_id_idx" ON "timetable_lessons"("plan_id", "teacher_id");

-- CreateIndex
CREATE INDEX "timetable_slots_school_id_plan_id_day_start_period_idx" ON "timetable_slots"("school_id", "plan_id", "day", "start_period");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_slots_lesson_id_card_index_key" ON "timetable_slots"("lesson_id", "card_index");

-- AddForeignKey
ALTER TABLE "timetable_plans" ADD CONSTRAINT "timetable_plans_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_plans" ADD CONSTRAINT "timetable_plans_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_plans" ADD CONSTRAINT "timetable_plans_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_campuses" ADD CONSTRAINT "timetable_campuses_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_campuses" ADD CONSTRAINT "timetable_campuses_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "timetable_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_rooms" ADD CONSTRAINT "timetable_rooms_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_rooms" ADD CONSTRAINT "timetable_rooms_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "timetable_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_rooms" ADD CONSTRAINT "timetable_rooms_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "timetable_campuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_lessons" ADD CONSTRAINT "timetable_lessons_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_lessons" ADD CONSTRAINT "timetable_lessons_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "timetable_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_lessons" ADD CONSTRAINT "timetable_lessons_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_lessons" ADD CONSTRAINT "timetable_lessons_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "academic_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_lessons" ADD CONSTRAINT "timetable_lessons_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "timetable_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "timetable_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "timetable_lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "timetable_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
