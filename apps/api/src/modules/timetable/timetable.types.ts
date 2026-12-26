export type TimetableDayPattern = 'MON_FRI' | 'MON_SAT' | 'SAT_THU';

export type TimetableWeekType = 'ALL' | 'ODD' | 'EVEN';

export interface TimetableDayConfig {
  day: number; // 0=Ahad, 1=Senin, 2=Selasa, 3=Rabu, 4=Kamis, 5=Jumat, 6=Sabtu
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

export const DEFAULT_TIMETABLE_RULES: TimetableRules = {
  preventTeacherConflict: true,
  preventRoomConflict: true,
  respectTeacherTimeOff: true,
  preventBreakSplit: true,
  preventSameSubjectSameDay: true,
  limitCampusMoves: true,
  requireGapOnCampusMove: true,
  respectTeacherMaxPeriods: true,
  requireOneFreeDayPerWeek: false,
  maxPeriodsPerTeacherDay: 7,
  maxCampusMovesPerDay: 1,
  minFreeDaysPerWeek: 1,
};

export function defaultDaysConfig(pattern: TimetableDayPattern): TimetableDayConfig[] {
  if (pattern === 'SAT_THU') {
    return [
      { day: 6, label: 'Sabtu', periods: 8 },
      { day: 0, label: 'Ahad', periods: 8 },
      { day: 1, label: 'Senin', periods: 8 },
      { day: 2, label: 'Selasa', periods: 8 },
      { day: 3, label: 'Rabu', periods: 8 },
      { day: 4, label: 'Kamis', periods: 8 },
    ];
  }
  if (pattern === 'MON_SAT') {
    return [
      { day: 1, label: 'Senin', periods: 8 },
      { day: 2, label: 'Selasa', periods: 8 },
      { day: 3, label: 'Rabu', periods: 8 },
      { day: 4, label: 'Kamis', periods: 8 },
      { day: 5, label: 'Jumat', periods: 6 },
      { day: 6, label: 'Sabtu', periods: 6 },
    ];
  }
  return [
    { day: 1, label: 'Senin', periods: 9 },
    { day: 2, label: 'Selasa', periods: 9 },
    { day: 3, label: 'Rabu', periods: 9 },
    { day: 4, label: 'Kamis', periods: 9 },
    { day: 5, label: 'Jumat', periods: 6 },
  ];
}
