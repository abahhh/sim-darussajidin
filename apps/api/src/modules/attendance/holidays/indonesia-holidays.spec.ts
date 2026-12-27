import { getIndonesiaHolidays } from './indonesia-holidays.js';

describe('getIndonesiaHolidays', () => {
  it('returns complete SKB national holidays for 2026 and 2027 without duplicates', () => {
    for (const year of [2026, 2027]) {
      const base = getIndonesiaHolidays(year, false);
      expect(base.complete).toBe(true);
      expect(base.items.length).toBeGreaterThanOrEqual(17);
      const dates = base.items.map((i) => i.date);
      expect(new Set(dates).size).toBe(dates.length);
      expect(dates).toContain(`${year}-01-01`);
      expect(dates).toContain(`${year}-08-17`);
      expect(dates).toContain(`${year}-12-25`);

      const withCuti = getIndonesiaHolidays(year, true);
      expect(withCuti.items.length).toBeGreaterThan(base.items.length);
      const cutiDates = withCuti.items.map((i) => i.date);
      expect(new Set(cutiDates).size).toBe(cutiDates.length);
    }
  });

  it('dynamically computes fixed, Christian, Islamic, and Chinese holidays for any future year', () => {
    const res2028 = getIndonesiaHolidays(2028, false);
    expect(res2028.complete).toBe(false);
    const dates2028 = res2028.items.map((i) => i.date);
    expect(new Set(dates2028).size).toBe(dates2028.length);
    expect(dates2028).toContain('2028-01-01');
    expect(dates2028).toContain('2028-01-26'); // Imlek
    expect(dates2028).toContain('2028-04-14'); // Jumat Agung
    expect(dates2028).toContain('2028-04-16'); // Paskah
    expect(dates2028).toContain('2028-08-17');
    expect(dates2028).toContain('2028-12-25');
    // Same-day collision (Kenaikan Yesus Kristus + 1 Muharram 1450 H) merged cleanly
    const merged = res2028.items.find((i) => i.date === '2028-05-25');
    expect(merged?.name).toContain('Kenaikan Yesus Kristus');
    expect(merged?.name).toContain('Tahun Baru Islam');

    const res2045 = getIndonesiaHolidays(2045, false);
    expect(res2045.items.length).toBeGreaterThanOrEqual(14);
    expect(res2045.items.every((i) => i.date.startsWith('2045-'))).toBe(true);
  });
});
