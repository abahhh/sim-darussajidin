import type {
  TimetableClassroomOption,
  TimetableLesson,
  TimetablePlan,
  TimetableSlot,
  TimetableTeacherOption,
} from './types';

export interface TimetableCard {
  lessonId: string;
  cardIndex: number;
  lesson: TimetableLesson;
}

export interface ConflictItem {
  type: 'teacher' | 'classroom' | 'room' | 'time_off' | 'school_block' | 'break_split';
  severity: 'hard' | 'soft';
  message: string;
  slotKey: string;
}

export interface DiagnosticReport {
  ok: boolean;
  weeklySlotCapacity: number;
  totalCards: number;
  totalJp: number;
  errors: string[];
  warnings: string[];
  classLoads: {
    classroomId: string;
    classroomName: string;
    rawJp: number;
    effectiveJp: number;
    capacity: number;
    overloaded: boolean;
  }[];
  teacherLoads: {
    teacherId: string;
    teacherName: string;
    totalJp: number;
    availableSlots: number;
    overloaded: boolean;
  }[];
}

export interface SolveResult {
  slots: TimetableSlot[];
  placedCount: number;
  totalCards: number;
  hardConflicts: number;
  softPenalty: number;
  campusMoves: number;
  attemptsRun: number;
  elapsedMs: number;
}

export function slotKey(lessonId: string, cardIndex: number): string {
  return `${lessonId}:${cardIndex}`;
}

export function expandLessonCards(lessons: TimetableLesson[]): TimetableCard[] {
  const cards: TimetableCard[] = [];
  for (const lesson of lessons) {
    for (let i = 0; i < lesson.count; i++) {
      cards.push({ lessonId: lesson.id, cardIndex: i, lesson });
    }
  }
  return cards;
}

export function getEffectiveCampusId(
  lesson: TimetableLesson,
  plan: TimetablePlan,
  roomCampusMap: Map<string, string | null>,
): string | null {
  if (lesson.roomId) {
    const rc = roomCampusMap.get(lesson.roomId);
    if (rc) return rc;
  }
  const firstClass = lesson.classroomIds[0];
  if (firstClass && plan.classroomCampusJson?.[firstClass]) {
    return plan.classroomCampusJson[firstClass] || null;
  }
  return null;
}

export function weekChannels(weekType?: string | null): ('ODD' | 'EVEN')[] {
  if (weekType === 'ODD') return ['ODD'];
  if (weekType === 'EVEN') return ['EVEN'];
  return ['ODD', 'EVEN'];
}

export function diagnoseTimetable(
  plan: TimetablePlan,
  classrooms: TimetableClassroomOption[],
  teachers: TimetableTeacherOption[],
): DiagnosticReport {
  const days = plan.daysConfigJson || [];
  const schoolBlockSet = new Set(
    (plan.schoolBlocksJson || []).map((b) => `${b.day}:${b.period}`),
  );

  let weeklySlotCapacity = 0;
  for (const d of days) {
    for (let p = 1; p <= d.periods; p++) {
      if (!schoolBlockSet.has(`${d.day}:${p}`)) {
        weeklySlotCapacity += 1;
      }
    }
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (days.length === 0 || weeklySlotCapacity === 0) {
    errors.push('Struktur hari dan jam pelajaran belum memiliki slot aktif.');
  }
  if (plan.lessons.length === 0) {
    warnings.push('Belum ada tugas mengajar. Tambahkan manual atau sinkronkan dari Akademik.');
  }

  const totalCards = plan.lessons.reduce((sum, l) => sum + l.count, 0);
  const totalJp = plan.lessons.reduce((sum, l) => sum + l.count * l.length, 0);

  const classLoads = classrooms.map((c) => {
    const classLessons = plan.lessons.filter((l) => l.classroomIds.includes(c.id));
    let rawJp = 0;
    const channelTotals: Record<'ODD' | 'EVEN', number> = { ODD: 0, EVEN: 0 };

    for (const ch of ['ODD', 'EVEN'] as const) {
      let nonMovingJp = 0;
      const movingGroupMax = new Map<string, number>();
      for (const l of classLessons) {
        if (!weekChannels(l.weekType).includes(ch)) continue;
        const jp = l.count * l.length;
        if (l.movingGroup) {
          const prev = movingGroupMax.get(l.movingGroup) ?? 0;
          if (jp > prev) movingGroupMax.set(l.movingGroup, jp);
        } else {
          nonMovingJp += jp;
        }
      }
      let movingEffective = 0;
      for (const v of movingGroupMax.values()) movingEffective += v;
      channelTotals[ch] = nonMovingJp + movingEffective;
    }

    for (const l of classLessons) rawJp += l.count * l.length;
    const effectiveJp = Math.max(channelTotals.ODD, channelTotals.EVEN);
    const overloaded = effectiveJp > weeklySlotCapacity;
    if (overloaded) {
      errors.push(
        `Kelas ${c.name} kelebihan beban (${effectiveJp} JP > kapasitas ${weeklySlotCapacity} JP/pekan).`,
      );
    }

    return {
      classroomId: c.id,
      classroomName: c.name,
      rawJp,
      effectiveJp,
      capacity: weeklySlotCapacity,
      overloaded,
    };
  });

  const teacherLoads = teachers
    .map((t) => {
      const tLessons = plan.lessons.filter((l) => l.teacherId === t.id);
      let oddJp = 0;
      let evenJp = 0;
      for (const l of tLessons) {
        const jp = l.count * l.length;
        const chs = weekChannels(l.weekType);
        if (chs.includes('ODD')) oddJp += jp;
        if (chs.includes('EVEN')) evenJp += jp;
      }
      const tJp = Math.max(oddJp, evenJp);
      const timeOff = new Set(
        (plan.teacherTimeOffJson?.[t.id] || []).map((s) => `${s.day}:${s.period}`),
      );
      let availableSlots = 0;
      for (const d of days) {
        for (let p = 1; p <= d.periods; p++) {
          const k = `${d.day}:${p}`;
          if (!schoolBlockSet.has(k) && !timeOff.has(k)) {
            availableSlots += 1;
          }
        }
      }
      const overloaded = tJp > availableSlots;
      if (overloaded) {
        errors.push(
          `Guru ${t.name} kelebihan beban (${tJp} JP > slot tersedia ${availableSlots} JP).`,
        );
      }
      return {
        teacherId: t.id,
        teacherName: t.name,
        totalJp: tJp,
        availableSlots,
        overloaded,
      };
    })
    .filter((t) => t.totalJp > 0);

  return {
    ok: errors.length === 0,
    weeklySlotCapacity,
    totalCards,
    totalJp,
    errors,
    warnings,
    classLoads,
    teacherLoads,
  };
}

export function detectConflicts(
  plan: TimetablePlan,
  slots: TimetableSlot[],
): { hard: ConflictItem[]; soft: ConflictItem[]; campusMoves: number } {
  const lessonMap = new Map(plan.lessons.map((l) => [l.id, l]));
  const roomCampusMap = new Map(plan.rooms.map((r) => [r.id, r.campusId]));
  const rules = plan.rulesJson;
  const schoolBlockSet = new Set(
    (plan.schoolBlocksJson || []).map((b) => `${b.day}:${b.period}`),
  );
  const breakSet = new Set(plan.breakAfterPeriods || []);

  const hard: ConflictItem[] = [];
  const soft: ConflictItem[] = [];

  const teacherGrid = new Map<string, TimetableSlot[]>();
  const classGrid = new Map<string, { slot: TimetableSlot; lesson: TimetableLesson }[]>();
  const roomGrid = new Map<string, TimetableSlot[]>();

  for (const s of slots) {
    const lesson = lessonMap.get(s.lessonId);
    if (!lesson) continue;
    const key = slotKey(s.lessonId, s.cardIndex);
    const channels = weekChannels(lesson.weekType);
    const timeOffSet = new Set(
      (plan.teacherTimeOffJson?.[lesson.teacherId] || []).map(
        (t) => `${t.day}:${t.period}`,
      ),
    );

    if (rules.preventBreakSplit && s.length > 1) {
      for (let p = s.startPeriod; p < s.startPeriod + s.length - 1; p++) {
        if (breakSet.has(p)) {
          soft.push({
            type: 'break_split',
            severity: 'soft',
            message: `Kartu memotong istirahat setelah JP ${p}.`,
            slotKey: key,
          });
          break;
        }
      }
    }

    for (let offset = 0; offset < s.length; offset++) {
      const p = s.startPeriod + offset;
      const dpKey = `${s.day}:${p}`;

      if (schoolBlockSet.has(dpKey)) {
        hard.push({
          type: 'school_block',
          severity: 'hard',
          message: `Menabrak blok waktu sekolah (JP ${p}).`,
          slotKey: key,
        });
      }

      if (rules.respectTeacherTimeOff && timeOffSet.has(dpKey)) {
        hard.push({
          type: 'time_off',
          severity: 'hard',
          message: `Menabrak waktu kosong guru (JP ${p}).`,
          slotKey: key,
        });
      }

      for (const ch of channels) {
        const tk = `${lesson.teacherId}:${ch}:${dpKey}`;
        const tArr = teacherGrid.get(tk) ?? [];
        if (tArr.length > 0 && rules.preventTeacherConflict) {
          hard.push({
            type: 'teacher',
            severity: 'hard',
            message: `Bentrok guru pada JP ${p}.`,
            slotKey: key,
          });
        }
        tArr.push(s);
        teacherGrid.set(tk, tArr);

        const effRoom = s.roomId || lesson.roomId;
        if (effRoom) {
          const rk = `${effRoom}:${ch}:${dpKey}`;
          const rArr = roomGrid.get(rk) ?? [];
          if (rArr.length > 0 && rules.preventRoomConflict) {
            hard.push({
              type: 'room',
              severity: 'hard',
              message: `Bentrok ruang khusus pada JP ${p}.`,
              slotKey: key,
            });
          }
          rArr.push(s);
          roomGrid.set(rk, rArr);
        }

        for (const cid of lesson.classroomIds) {
          const ck = `${cid}:${ch}:${dpKey}`;
          const cArr = classGrid.get(ck) ?? [];
          const hasRealConflict = cArr.some((existing) => {
            if (
              lesson.movingGroup &&
              existing.lesson.movingGroup &&
              lesson.movingGroup === existing.lesson.movingGroup &&
              existing.lesson.id !== lesson.id
            ) {
              return false;
            }
            return true;
          });
          if (hasRealConflict) {
            hard.push({
              type: 'classroom',
              severity: 'hard',
              message: `Bentrok jadwal kelas pada JP ${p}.`,
              slotKey: key,
            });
          }
          cArr.push({ slot: s, lesson });
          classGrid.set(ck, cArr);
        }
      }
    }
  }

  let campusMoves = 0;
  const teacherDaySlots = new Map<string, { start: number; campus: string }[]>();
  for (const s of slots) {
    const lesson = lessonMap.get(s.lessonId);
    if (!lesson) continue;
    const campus = getEffectiveCampusId(lesson, plan, roomCampusMap);
    if (!campus) continue;
    const k = `${lesson.teacherId}:${s.day}`;
    const arr = teacherDaySlots.get(k) ?? [];
    arr.push({ start: s.startPeriod, campus });
    teacherDaySlots.set(k, arr);
  }
  for (const arr of teacherDaySlots.values()) {
    arr.sort((a, b) => a.start - b.start);
    for (let i = 1; i < arr.length; i++) {
      if (arr[i].campus !== arr[i - 1].campus) campusMoves += 1;
    }
  }

  return { hard, soft, campusMoves };
}
