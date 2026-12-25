CREATE TABLE "tahfizh_halaqahs" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "tahfizh_halaqahs_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "tahfizh_memberships" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "halaqah_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tahfizh_memberships_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tahfizh_halaqahs_school_id_name_key" ON "tahfizh_halaqahs"("school_id", "name");
CREATE INDEX "tahfizh_halaqahs_school_id_teacher_id_idx" ON "tahfizh_halaqahs"("school_id", "teacher_id");
CREATE UNIQUE INDEX "tahfizh_memberships_school_id_student_id_key" ON "tahfizh_memberships"("school_id", "student_id");
CREATE INDEX "tahfizh_memberships_school_id_halaqah_id_idx" ON "tahfizh_memberships"("school_id", "halaqah_id");
ALTER TABLE "tahfizh_halaqahs" ADD CONSTRAINT "tahfizh_halaqahs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_halaqahs" ADD CONSTRAINT "tahfizh_halaqahs_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_memberships" ADD CONSTRAINT "tahfizh_memberships_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_memberships" ADD CONSTRAINT "tahfizh_memberships_halaqah_id_fkey" FOREIGN KEY ("halaqah_id") REFERENCES "tahfizh_halaqahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_memberships" ADD CONSTRAINT "tahfizh_memberships_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
