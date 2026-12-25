CREATE TABLE "tahfizh_semester_grades" (
  "id" UUID NOT NULL,
  "school_id" UUID NOT NULL,
  "student_id" UUID NOT NULL,
  "term_id" UUID NOT NULL,
  "snapshot" JSONB NOT NULL,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "tahfizh_semester_grades_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tahfizh_semester_grades_school_id_student_id_term_id_key" ON "tahfizh_semester_grades"("school_id", "student_id", "term_id");
CREATE INDEX "tahfizh_semester_grades_school_id_term_id_idx" ON "tahfizh_semester_grades"("school_id", "term_id");
ALTER TABLE "tahfizh_semester_grades" ADD CONSTRAINT "tahfizh_semester_grades_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_semester_grades" ADD CONSTRAINT "tahfizh_semester_grades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_semester_grades" ADD CONSTRAINT "tahfizh_semester_grades_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
