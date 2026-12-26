export type TimetableDayPattern = 'MON_FRI' | 'MON_SAT' | 'SAT_THU';
export type TimetableStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type TimetableWeekType = 'ALL' | 'ODD' | 'EVEN';
export type OptimizationMode = 'fast' | 'balanced' | 'max';

export interface TimetableDayConfig {
  day: number; // 0=Ahad, 1=Senin..6=Sabtu
  label: string;
  periods: number;
  startTime?: string;
  periodDuration?: number;
  breakDuration?: number;
}

export interface TimetableRules {
  preventTeacherConflict: boolean;
  preventRoomConflict: boolean;
  respectTeacherTimeOff: boolean;
  preventBreakSplit: boolean;
  preventSameSubjectSameDay: boolean;
  limitCampusMoves: boolean;
  requireGapOnCampusMove: boolean;
  respectTeacherMaxPeriods: boolean;
  requireOneFreeDayPerWeek: boolean;
  maxPeriodsPerTeacherDay: number;
  maxCampusMovesPerDay: number;
  minFreeDaysPerWeek: number;
}

export interface TimetableSchoolBlock {
  day: number;
  period: number;
  label?: string;
}

export interface TimetableTimeOffSlot {
  day: number;
  period: number;
}

export interface TimetableSignature {
  place?: string;
  date?: string;
  principalName?: string;
  curriculumHeadName?: string;
}

export interface TimetableCampus {
  id: string;
  code: string;
  name: string;
}

export interface TimetableRoom {
  id: string;
  code: string;
  name: string;
  campusId: string | null;
  notes: string | null;
}

export interface TimetableLesson {
  id: string;
  teacherId: string;
  subjectId: string;
  classroomIds: string[];
  count: number;
  length: number;
  roomId: string | null;
  movingGroup: string | null;
  weekType?: TimetableWeekType;
  fixedDay: number | null;
  fixedPeriod: number | null;
}

export interface TimetableSlot {
  id?: string;
  lessonId: string;
  cardIndex: number;
  day: number;
  startPeriod: number;
  length: number;
  roomId: string | null;
  locked: boolean;
}

export interface TimetablePlan {
  id: string;
  academicYearId: string;
  termId: string | null;
  name: string;
  status: TimetableStatus;
  dayPattern: TimetableDayPattern;
  daysConfigJson: TimetableDayConfig[];
  startTime: string;
  periodDuration: number;
  breakDuration: number;
  breakAfterPeriods: number[];
  rulesJson: TimetableRules;
  schoolBlocksJson: TimetableSchoolBlock[];
  teacherTimeOffJson: Record<string, TimetableTimeOffSlot[]>;
  teacherMaxPeriodsJson: Record<string, number>;
  teacherCodesJson: Record<string, string>;
  subjectColorsJson: Record<string, string>;
  classroomCampusJson: Record<string, string>;
  signatureJson: TimetableSignature;
  publishedAt: string | null;
  campuses: TimetableCampus[];
  rooms: TimetableRoom[];
  lessons: TimetableLesson[];
  slots: TimetableSlot[];
}

export interface TimetableClassroomOption {
  id: string;
  name: string;
  gradeLevel: { id: string; name: string; order: number };
  major: { id: string; code: string; name: string } | null;
  homeroomTeacher: { id: string; name: string } | null;
}

export interface TimetableTeacherOption {
  id: string;
  name: string;
  nip: string | null;
  ptkType: string | null;
  subjectSpecialty: string | null;
  userId: string | null;
}

export interface TimetableSubjectOption {
  id: string;
  code: string;
  name: string;
  group: string | null;
}

export interface TimetableAcademicYearOption {
  id: string;
  name: string;
  isActive: boolean;
  terms: { id: string; name: string; isActive: boolean }[];
}

export interface TimetableWorkspace {
  school: { id: string; name: string } | null;
  academicYears: TimetableAcademicYearOption[];
  selectedAcademicYearId: string | null;
  selectedTermId: string | null;
  classrooms: TimetableClassroomOption[];
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  plan: TimetablePlan | null;
}

export interface PeriodTimeRow {
  type: 'period' | 'break';
  period?: number;
  label: string;
  startTime: string;
  endTime: string;
}

function minutesToHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function buildPeriodTimeRows(
  maxPeriods: number,
  startTime: string,
  periodDuration: number,
  breakDuration: number,
  breakAfterPeriods: number[],
): PeriodTimeRow[] {
  const [hStr, mStr] = (startTime || '07:00').split(':');
  let cursor = (Number(hStr) || 7) * 60 + (Number(mStr) || 0);
  const breakSet = new Set(breakAfterPeriods || []);
  const rows: PeriodTimeRow[] = [];

  for (let p = 1; p <= maxPeriods; p++) {
    const start = minutesToHHMM(cursor);
    cursor += periodDuration || 45;
    const end = minutesToHHMM(cursor);
    rows.push({
      type: 'period',
      period: p,
      label: `JP ${p}`,
      startTime: start,
      endTime: end,
    });
    if (breakSet.has(p) && p < maxPeriods) {
      const bStart = minutesToHHMM(cursor);
      cursor += breakDuration || 15;
      const bEnd = minutesToHHMM(cursor);
      rows.push({
        type: 'break',
        label: 'Istirahat',
        startTime: bStart,
        endTime: bEnd,
      });
    }
  }
  return rows;
}

export function getDayPeriodTimeRange(
  dayConfig: TimetableDayConfig | undefined,
  defaults: {
    startTime: string;
    periodDuration: number;
    breakDuration: number;
    breakAfterPeriods: number[];
  },
  startPeriod: number,
  length: number,
): string {
  const rows = buildPeriodTimeRows(
    Math.max(dayConfig?.periods ?? 10, startPeriod + length),
    dayConfig?.startTime || defaults.startTime,
    dayConfig?.periodDuration || defaults.periodDuration,
    dayConfig?.breakDuration || defaults.breakDuration,
    defaults.breakAfterPeriods,
  );
  const first = rows.find((r) => r.type === 'period' && r.period === startPeriod);
  const last = rows.find(
    (r) => r.type === 'period' && r.period === startPeriod + length - 1,
  );
  if (!first || !last) return `JP ${startPeriod}`;
  return `${first.startTime}–${last.endTime}`;
}

