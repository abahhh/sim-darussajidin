import { attendancePercent, monthPeriods, percent } from './period.js';

describe('Tahfizh recap calculation', () => {
  it('splits calendar weeks at month boundaries without gaps or duplicates', () => {
    expect(monthPeriods('2026-12')).toEqual([
      { start: '2026-12-01', end: '2026-12-06' },
      { start: '2026-12-07', end: '2026-12-13' },
      { start: '2026-12-14', end: '2026-12-20' },
      { start: '2026-12-21', end: '2026-12-27' },
      { start: '2026-12-28', end: '2026-12-31' },
    ]);
    expect(monthPeriods('2027-01')[0]).toEqual({ start: '2027-01-01', end: '2027-01-03' });
    expect(monthPeriods('2024-02').at(-1)?.end).toBe('2024-02-29');
    expect(monthPeriods('2026-08')).toHaveLength(6);
    expect(() => monthPeriods('2026-13')).toThrow();
  });
  it('keeps actual percentages, including achievement above target and undefined denominators', () => {
    expect(attendancePercent(14, 1)).toBe(93.33);
    expect(attendancePercent(0, 0)).toBeNull();
    expect(attendancePercent(0, 5)).toBe(0);
    expect(percent(48, 80)).toBe(60);
    expect(percent(90, 80)).toBe(112.5);
    expect(percent(10, 0)).toBeNull();
  });
});
