CREATE TABLE "tahfizh_exam_scores" (
  "id" UUID NOT NULL,
  "school_id" UUID NOT NULL,
  "student_id" UUID NOT NULL,
  "page" INTEGER NOT NULL,
  "score" INTEGER NOT NULL,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "tahfizh_exam_scores_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "tahfizh_exam_scores_page_check" CHECK ("page" BETWEEN 2 AND 601),
  CONSTRAINT "tahfizh_exam_scores_score_check" CHECK ("score" BETWEEN 0 AND 100)
);
CREATE UNIQUE INDEX "tahfizh_exam_scores_school_id_student_id_page_key" ON "tahfizh_exam_scores"("school_id", "student_id", "page");
ALTER TABLE "tahfizh_exam_scores" ADD CONSTRAINT "tahfizh_exam_scores_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_exam_scores" ADD CONSTRAINT "tahfizh_exam_scores_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
