import type { Prisma } from '../../src/generated/prisma/client.js';
import {
  DEFAULT_TIMETABLE_RULES,
  type TimetableDayConfig,
} from '../../src/modules/timetable/timetable.types.js';
import type { DemoSeedContext } from './context.js';

const DEMO_DAYS_CONFIG: TimetableDayConfig[] = [
  { day: 1, label: 'Senin', periods: 8 },
  { day: 2, label: 'Selasa', periods: 8 },
  { day: 3, label: 'Rabu', periods: 8 },
  { day: 4, label: 'Kamis', periods: 8 },
  { day: 5, label: 'Jumat', periods: 6, startTime: '07:30', periodDuration: 35 },
];

const BREAK_AFTER = [3, 6];
const SCHOOL_BLOCKS = [{ day: 1, period: 1, label: 'Upacara Bendera' }];
const PALETTE = [
  '#059669',
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#dc2626',
  '#4f46e5',
];

function weekChannels(weekType: 'ALL' | 'ODD' | 'EVEN'): ('ODD' | 'EVEN')[] {
  if (weekType === 'ODD') return ['ODD'];
  if (weekType === 'EVEN') return ['EVEN'];
  return ['ODD', 'EVEN'];
}

function makeTeacherCode(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'GRU';
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return parts
    .slice(0, 3)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export async function seedTimetableDemo(ctx: DemoSeedContext): Promise<void> {
  const { prisma, schoolId, academicYearId, termId, classrooms, teachers } = ctx;
  if (classrooms.length === 0 || teachers.length === 0) return;

  const existing = await prisma.timetablePlan.count({ where: { schoolId } });
  if (existing > 0) return;

  const subjects = await prisma.academicSubject.findMany({
    where: { schoolId },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    select: { id: true, code: true, name: true },
  });
  if (subjects.length === 0) return;

  const targetClasses = classrooms.slice(0, 4);
  const subjectColors: Record<string, string> = {};
  subjects.forEach((s, idx) => {
    subjectColors[s.id] = PALETTE[idx % PALETTE.length];
  });

  const teacherCodes: Record<string, string> = {};
  teachers.forEach((t, idx) => {
    teacherCodes[t.id] = `${makeTeacherCode(t.name)}${idx + 1}`;
  });

  const teacherTimeOff: Record<string, { day: number; period: number }[]> = {
    [teachers[0].id]: [
      { day: 5, period: 5 },
      { day: 5, period: 6 },
    ],
  };

  const plan = await prisma.timetablePlan.create({
    data: {
      schoolId,
      academicYearId,
      termId,
      name: 'Jadwal Pelajaran Semester Aktif',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      dayPattern: 'MON_FRI',
      daysConfigJson: DEMO_DAYS_CONFIG as unknown as Prisma.InputJsonValue,
      startTime: '07:00',
      periodDuration: 45,
      breakDuration: 15,
      breakAfterPeriods: BREAK_AFTER,
      rulesJson: { ...DEFAULT_TIMETABLE_RULES },
      schoolBlocksJson: SCHOOL_BLOCKS,
      teacherTimeOffJson: teacherTimeOff,
      teacherMaxPeriodsJson: {},
      teacherCodesJson: teacherCodes,
      subjectColorsJson: subjectColors,
      classroomCampusJson: {},
    },
  });

  const [campusMain, campusLab] = await Promise.all([
    prisma.timetableCampus.create({
      data: { schoolId, planId: plan.id, code: 'G1', name: 'Gedung Utama' },
    }),
    prisma.timetableCampus.create({
      data: { schoolId, planId: plan.id, code: 'G2', name: 'Gedung Praktik & Lab' },
    }),
  ]);

  const [roomLabKom, roomLabIpa] = await Promise.all([
    prisma.timetableRoom.create({
      data: {
        schoolId,
        planId: plan.id,
        campusId: campusLab.id,
        code: 'LAB-KOM',
        name: 'Lab Komputer',
        notes: 'Ruang praktik komputer & informatika',
      },
    }),
    prisma.timetableRoom.create({
      data: {
        schoolId,
        planId: plan.id,
        campusId: campusLab.id,
        code: 'LAB-PRK',
        name: 'Ruang Praktik & Bengkel',
        notes: 'Ruang praktik proyek dan kewirausahaan',
      },
    }),
  ]);

  const classroomCampus: Record<string, string> = {};
  for (const c of targetClasses) {
    classroomCampus[c.id] = campusMain.id;
  }
  await prisma.timetablePlan.update({
    where: { id: plan.id },
    data: { classroomCampusJson: classroomCampus },
  });

  // Build realistic lessons:
  // - Classes 0..1 (or all if <3): Regular (ALL)
  // - Class 2 (if exists): Semi Blok — core subjects ALL, last 2 subjects alternate ODD / EVEN
  type LessonSpec = {
    teacherId: string;
    subjectId: string;
    classroomIds: string[];
    count: number;
    length: number;
    roomId: string | null;
    weekType: 'ALL' | 'ODD' | 'EVEN';
  };

  const specs: LessonSpec[] = [];
  targetClasses.forEach((cls, cIdx) => {
    const isSemiBlockClass = cIdx === 2 && subjects.length >= 4;
    subjects.forEach((subj, sIdx) => {
      const teacher = teachers[(sIdx + cIdx) % teachers.length];
      const isLabKom = subj.code === 'INF';
      const isLabPrk = subj.code === 'PKK';
      const roomId = isLabKom ? roomLabKom.id : isLabPrk ? roomLabIpa.id : null;

      let weekType: 'ALL' | 'ODD' | 'EVEN' = 'ALL';
      if (isSemiBlockClass && sIdx === subjects.length - 2) {
        weekType = 'ODD';
      } else if (isSemiBlockClass && sIdx === subjects.length - 1) {
        weekType = 'EVEN';
      }

      specs.push({
        teacherId: teacher.id,
        subjectId: subj.id,
        classroomIds: [cls.id],
        count: weekType === 'ALL' ? 2 : 2,
        length: 2,
        roomId,
        weekType,
      });
    });
  });

  const createdLessons = [];
  for (const spec of specs) {
    const lesson = await prisma.timetableLesson.create({
      data: {
        schoolId,
        planId: plan.id,
        teacherId: spec.teacherId,
        subjectId: spec.subjectId,
        classroomIds: spec.classroomIds,
        count: spec.count,
        length: spec.length,
        roomId: spec.roomId,
        weekType: spec.weekType,
      },
    });
    createdLessons.push(lesson);
  }

  // Deterministic conflict-free greedy placement
  const blockSet = new Set(SCHOOL_BLOCKS.map((b) => `${b.day}:${b.period}`));
  const breakSet = new Set(BREAK_AFTER);
  const teacherBusy = new Set<string>();
  const classBusy = new Set<string>();
  const roomBusy = new Set<string>();
  const classDaySubject = new Set<string>();

  const timeOffSet = new Set<string>();
  for (const [tid, list] of Object.entries(teacherTimeOff)) {
    for (const s of list) timeOffSet.add(`${tid}:${s.day}:${s.period}`);
  }

  const slotsToCreate: Prisma.TimetableSlotCreateManyInput[] = [];

  for (let lIdx = 0; lIdx < createdLessons.length; lIdx += 1) {
    const lesson = createdLessons[lIdx];
    const channels = weekChannels(lesson.weekType as 'ALL' | 'ODD' | 'EVEN');

    for (let cardIndex = 0; cardIndex < lesson.count; cardIndex += 1) {
      let placed = false;
      const dayOrder = DEMO_DAYS_CONFIG.map(
        (_, i) => DEMO_DAYS_CONFIG[(i + cardIndex * 2 + lIdx) % DEMO_DAYS_CONFIG.length],
      );

      for (const dayCfg of dayOrder) {
        if (placed) break;
        const maxStart = dayCfg.periods - lesson.length + 1;
        for (let startP = 1; startP <= maxStart; startP += 1) {
          // Avoid splitting across break
          let splitsBreak = false;
          for (let p = startP; p < startP + lesson.length - 1; p += 1) {
            if (breakSet.has(p)) {
              splitsBreak = true;
              break;
            }
          }
          if (splitsBreak) continue;

          // Prefer spreading same subject across different days
          const sameDayKey = `${lesson.classroomIds[0]}:${lesson.subjectId}:${dayCfg.day}`;
          if (classDaySubject.has(sameDayKey)) continue;

          let conflict = false;
          for (let off = 0; off < lesson.length; off += 1) {
            const p = startP + off;
            if (blockSet.has(`${dayCfg.day}:${p}`)) {
              conflict = true;
              break;
            }
            if (timeOffSet.has(`${lesson.teacherId}:${dayCfg.day}:${p}`)) {
              conflict = true;
              break;
            }
            for (const ch of channels) {
              if (teacherBusy.has(`${lesson.teacherId}:${ch}:${dayCfg.day}:${p}`)) {
                conflict = true;
                break;
              }
              if (lesson.roomId && roomBusy.has(`${lesson.roomId}:${ch}:${dayCfg.day}:${p}`)) {
                conflict = true;
                break;
              }
              for (const cid of lesson.classroomIds) {
                if (classBusy.has(`${cid}:${ch}:${dayCfg.day}:${p}`)) {
                  conflict = true;
                  break;
                }
              }
              if (conflict) break;
            }
            if (conflict) break;
          }

          if (!conflict) {
            for (let off = 0; off < lesson.length; off += 1) {
              const p = startP + off;
              for (const ch of channels) {
                teacherBusy.add(`${lesson.teacherId}:${ch}:${dayCfg.day}:${p}`);
                if (lesson.roomId) roomBusy.add(`${lesson.roomId}:${ch}:${dayCfg.day}:${p}`);
                for (const cid of lesson.classroomIds) {
                  classBusy.add(`${cid}:${ch}:${dayCfg.day}:${p}`);
                }
              }
            }
            classDaySubject.add(sameDayKey);
            slotsToCreate.push({
              schoolId,
              planId: plan.id,
              lessonId: lesson.id,
              cardIndex,
              day: dayCfg.day,
              startPeriod: startP,
              length: lesson.length,
              roomId: lesson.roomId,
              locked: lIdx === 0 && cardIndex === 0,
            });
            placed = true;
            break;
          }
        }
      }
    }
  }

  if (slotsToCreate.length > 0) {
    await prisma.timetableSlot.createMany({ data: slotsToCreate });
  }
}
