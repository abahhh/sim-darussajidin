CREATE TABLE "tahfizh_baselines" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "start_month" DATE NOT NULL,
    "initial_blocks" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "tahfizh_baselines_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tahfizh_baselines_school_id_student_id_key" ON "tahfizh_baselines"("school_id", "student_id");
ALTER TABLE "tahfizh_baselines" ADD CONSTRAINT "tahfizh_baselines_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_baselines" ADD CONSTRAINT "tahfizh_baselines_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_baselines" ADD CONSTRAINT "tahfizh_baselines_initial_blocks_check" CHECK ("initial_blocks" BETWEEN 0 AND 2400);
CREATE TABLE "tahfizh_monthly_targets" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "target_blocks" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "tahfizh_monthly_targets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tahfizh_monthly_targets_school_id_student_id_month_key" ON "tahfizh_monthly_targets"("school_id", "student_id", "month");
ALTER TABLE "tahfizh_monthly_targets" ADD CONSTRAINT "tahfizh_monthly_targets_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_monthly_targets" ADD CONSTRAINT "tahfizh_monthly_targets_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_monthly_targets" ADD CONSTRAINT "tahfizh_monthly_targets_target_blocks_check" CHECK ("target_blocks" BETWEEN 0 AND 2400);
CREATE TABLE "tahfizh_weekly_recaps" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "halaqah_id" UUID NOT NULL,
    "period_start" DATE NOT NULL,
    "present" INTEGER NOT NULL,
    "absent" INTEGER NOT NULL,
    "baid" INTEGER NOT NULL,
    "qarib" INTEGER NOT NULL,
    "ziyadah" INTEGER NOT NULL,
    "achieved_blocks" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "tahfizh_weekly_recaps_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tahfizh_weekly_recaps_school_id_student_id_period_start_key" ON "tahfizh_weekly_recaps"("school_id", "student_id", "period_start");
CREATE INDEX "tahfizh_weekly_recaps_school_id_halaqah_id_period_start_idx" ON "tahfizh_weekly_recaps"("school_id", "halaqah_id", "period_start");
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_halaqah_id_fkey" FOREIGN KEY ("halaqah_id") REFERENCES "tahfizh_halaqahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_present_check" CHECK ("present" BETWEEN 0 AND 1000);
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_absent_check" CHECK ("absent" BETWEEN 0 AND 1000);
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_baid_check" CHECK ("baid" BETWEEN 0 AND 1000);
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_qarib_check" CHECK ("qarib" BETWEEN 0 AND 1000);
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_ziyadah_check" CHECK ("ziyadah" BETWEEN 0 AND 1000);
ALTER TABLE "tahfizh_weekly_recaps" ADD CONSTRAINT "tahfizh_weekly_recaps_achieved_blocks_check" CHECK ("achieved_blocks" BETWEEN 0 AND 2400);
