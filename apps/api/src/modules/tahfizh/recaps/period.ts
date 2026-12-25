import { BadRequestException } from '@nestjs/common';
import { addDays, parseYmd, ymd } from '../../../common/utils/dates.js';

// Monday–Sunday weeks, clipped to the calendar month (no cross-month double count).
export function monthPeriods(month: string) {
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new BadRequestException('Bulan tidak valid');
  const first = parseYmd(month + '-01');
  const next = new Date(first);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const periods: { start: string; end: string }[] = [];
  for (let start = first; start < next;) {
    const days = 7 - (start.getUTCDay() + 6) % 7;
    const endExclusive = new Date(Math.min(next.getTime(), addDays(start, days).getTime()));
    periods.push({ start: ymd(start), end: ymd(addDays(endExclusive, -1)) });
    start = endExclusive;
  }
  return periods;
}

export function attendancePercent(present: number, absent: number) {
  return percent(present, present + absent);
}

export function percent(value: number, target: number): number | null {
  return target > 0 ? Math.round(value * 10000 / target) / 100 : null;
}
