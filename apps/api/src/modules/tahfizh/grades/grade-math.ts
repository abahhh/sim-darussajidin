export type MonthGrade = {
  month: string;
  target: number | null;
  achieved: number | null;
  present: number | null;
  absent: number | null;
};
export const roundScore = (n: number) => Math.round(n * 100) / 100;
export const percentage = (value: number, target: number) => target > 0 ? roundScore(value * 100 / target) : null;

export function semesterTotals(months: readonly MonthGrade[]) {
  const tracked = months.filter((m) => m.target !== null && m.achieved !== null);
  const attendance = months.filter((m) => m.present !== null && m.absent !== null);
  const target = months.reduce((s,m) => s + (m.target ?? 0), 0);
  const achieved = tracked.reduce((s,m) => s + (m.achieved ?? 0), 0);
  const present = attendance.reduce((s,m) => s + (m.present ?? 0), 0);
  const absent = attendance.reduce((s,m) => s + (m.absent ?? 0), 0);
  const incomplete = months.filter((m) => (m.target !== null && m.target > 0 && m.achieved === null) || (m.target === null && m.achieved !== null)).map((m) => m.month);
  return { target, achieved, present, absent, incomplete,
    achievement: incomplete.length ? null : percentage(achieved, target),
    effort: percentage(present, present + absent),
  };
}
export function gradeLabel(n: number) {
  // Preserve the thresholds in the existing workbook; do not cap achievement.
  return n > 89 ? 'MUMTAZ' : n > 79 ? 'JAYYID JIDDAN' : n > 69 ? 'JAYYID' : n > 59 ? 'MAQBUL' : n > 49 ? 'DHOIF' : 'MARDUD';
}
export function finalGrade(values: readonly (number | null)[]) {
  if (values.length !== 7 || values.some((v) => v === null)) return null;
  const score = roundScore(values.reduce<number>((sum, v) => sum + (v ?? 0), 0) / 7);
  return { score, grade: gradeLabel(score) };
}
export function calendarMonths(start: Date, end: Date): string[] {
  const months: string[] = [];
  const day = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (day <= end && months.length < 24) {
    months.push(day.toISOString().slice(0,7));
    day.setUTCMonth(day.getUTCMonth()+1);
  }
  return months;
}

// One level per five juz (400 blocks); 0 blocks is level 1, unknown remains null.
export function tahfizhLevel(totalBlocks: number | null): number | null {
  return totalBlocks === null ? null : Math.min(6, Math.max(1, Math.ceil(totalBlocks / 400)));
}
