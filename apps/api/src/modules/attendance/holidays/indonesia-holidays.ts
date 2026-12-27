export interface IndonesiaHolidayPreset {
  date: string;
  name: string;
  cutiBersama?: boolean;
}

const PRESETS_BY_YEAR: Record<number, IndonesiaHolidayPreset[]> = {
  2026: [
    { date: '2026-01-01', name: 'Tahun Baru 2026 Masehi' },
    { date: '2026-01-16', name: 'Isra Mikraj Nabi Muhammad SAW' },
    { date: '2026-02-16', name: 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili', cutiBersama: true },
    { date: '2026-02-17', name: 'Tahun Baru Imlek 2577 Kongzili' },
    {
      date: '2026-03-18',
      name: 'Cuti Bersama Hari Suci Nyepi (Tahun Baru Saka 1948)',
      cutiBersama: true,
    },
    { date: '2026-03-19', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)' },
    { date: '2026-03-20', name: 'Cuti Bersama Hari Raya Idulfitri 1447 H', cutiBersama: true },
    { date: '2026-03-21', name: 'Hari Raya Idulfitri 1447 Hijriah' },
    { date: '2026-03-22', name: 'Hari Raya Idulfitri 1447 Hijriah (Hari Kedua)' },
    { date: '2026-03-23', name: 'Cuti Bersama Hari Raya Idulfitri 1447 H', cutiBersama: true },
    { date: '2026-03-24', name: 'Cuti Bersama Hari Raya Idulfitri 1447 H', cutiBersama: true },
    { date: '2026-04-03', name: 'Wafat Yesus Kristus (Jumat Agung)' },
    { date: '2026-04-05', name: 'Kebangkitan Yesus Kristus (Paskah)' },
    { date: '2026-05-01', name: 'Hari Buruh Internasional' },
    { date: '2026-05-14', name: 'Kenaikan Yesus Kristus' },
    { date: '2026-05-15', name: 'Cuti Bersama Kenaikan Yesus Kristus', cutiBersama: true },
    { date: '2026-05-27', name: 'Hari Raya Iduladha 1447 Hijriah' },
    { date: '2026-05-28', name: 'Cuti Bersama Hari Raya Iduladha 1447 H', cutiBersama: true },
    { date: '2026-05-31', name: 'Hari Raya Waisak 2570 BE' },
    { date: '2026-06-01', name: 'Hari Lahir Pancasila' },
    { date: '2026-06-16', name: 'Tahun Baru Islam 1448 Hijriah (1 Muharram)' },
    { date: '2026-08-17', name: 'Hari Proklamasi Kemerdekaan Republik Indonesia' },
    { date: '2026-08-25', name: 'Maulid Nabi Muhammad SAW' },
    { date: '2026-12-24', name: 'Cuti Bersama Hari Raya Natal', cutiBersama: true },
    { date: '2026-12-25', name: 'Hari Raya Natal (Kelahiran Yesus Kristus)' },
  ],
  2027: [
    { date: '2027-01-01', name: 'Tahun Baru 2027 Masehi' },
    { date: '2027-01-05', name: 'Isra Mikraj Nabi Muhammad SAW 1448 Hijriah' },
    { date: '2027-02-05', name: 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili', cutiBersama: true },
    { date: '2027-02-06', name: 'Tahun Baru Imlek 2578 Kongzili' },
    { date: '2027-03-08', name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)' },
    { date: '2027-03-09', name: 'Cuti Bersama Hari Raya Idulfitri 1448 H', cutiBersama: true },
    { date: '2027-03-10', name: 'Hari Raya Idulfitri 1448 Hijriah' },
    { date: '2027-03-11', name: 'Hari Raya Idulfitri 1448 Hijriah (Hari Kedua)' },
    { date: '2027-03-12', name: 'Cuti Bersama Hari Raya Idulfitri 1448 H', cutiBersama: true },
    { date: '2027-03-26', name: 'Wafat Yesus Kristus (Jumat Agung)' },
    { date: '2027-03-28', name: 'Kebangkitan Yesus Kristus (Paskah)' },
    { date: '2027-05-01', name: 'Hari Buruh Internasional' },
    { date: '2027-05-06', name: 'Kenaikan Yesus Kristus' },
    { date: '2027-05-17', name: 'Hari Raya Iduladha 1448 Hijriah' },
    { date: '2027-05-20', name: 'Hari Raya Waisak 2571 BE' },
    { date: '2027-06-01', name: 'Hari Lahir Pancasila' },
    { date: '2027-06-06', name: 'Tahun Baru Islam 1449 Hijriah (1 Muharram)' },
    { date: '2027-08-15', name: 'Maulid Nabi Muhammad SAW 1449 Hijriah' },
    { date: '2027-08-17', name: 'Hari Proklamasi Kemerdekaan Republik Indonesia' },
    { date: '2027-12-25', name: 'Hari Raya Natal (Kelahiran Yesus Kristus)' },
    { date: '2027-12-26', name: 'Isra Mikraj Nabi Muhammad SAW 1449 Hijriah' },
  ],
};

function utcYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(date: Date, delta: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + delta);
  return copy;
}

/** Anonymous Gregorian Computus algorithm for Easter Sunday (UTC). */
function computeEasterUtc(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function getCalendarParts(
  fmt: Intl.DateTimeFormat,
  date: Date,
): { month: number; day: number; year: string } {
  let month = 0;
  let day = 0;
  let year = '';
  for (const part of fmt.formatToParts(date)) {
    if (part.type === 'month') month = Number(part.value);
    else if (part.type === 'day') day = Number(part.value);
    else if (part.type === 'year') year = part.value;
  }
  return { month, day, year };
}

function computeDynamicIndonesiaHolidays(year: number): IndonesiaHolidayPreset[] {
  const byDate = new Map<string, string[]>();
  const add = (date: string, name: string) => {
    const list = byDate.get(date);
    if (list) {
      if (!list.includes(name)) list.push(name);
    } else {
      byDate.set(date, [name]);
    }
  };

  // 1. Tanggal tetap (Gregorian)
  add(`${year}-01-01`, `Tahun Baru ${year} Masehi`);
  add(`${year}-05-01`, 'Hari Buruh Internasional');
  add(`${year}-06-01`, 'Hari Lahir Pancasila');
  add(`${year}-08-17`, 'Hari Proklamasi Kemerdekaan Republik Indonesia');
  add(`${year}-12-25`, 'Hari Raya Natal (Kelahiran Yesus Kristus)');

  // 2. Hari besar Kristen (rumus Paskah Gregorian — akurat untuk semua tahun)
  const easter = computeEasterUtc(year);
  add(utcYmd(addUtcDays(easter, -2)), 'Wafat Yesus Kristus (Jumat Agung)');
  add(utcYmd(easter), 'Kebangkitan Yesus Kristus (Paskah)');
  add(utcYmd(addUtcDays(easter, 39)), 'Kenaikan Yesus Kristus');

  // 3. Hari besar Islam (kalender Hijriah bawaan Node/ICU) & Imlek (kalender Tionghoa bawaan ICU)
  const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const chineseFmt = new Intl.DateTimeFormat('en-u-ca-chinese', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  });

  for (
    const cursor = new Date(Date.UTC(year, 0, 1));
    cursor.getUTCFullYear() === year;
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const ymd = utcYmd(cursor);
    const h = getCalendarParts(hijriFmt, cursor);
    if (h.month === 1 && h.day === 1) {
      add(ymd, `Tahun Baru Islam ${h.year} Hijriah (1 Muharram)`);
    } else if (h.month === 3 && h.day === 12) {
      add(ymd, `Maulid Nabi Muhammad SAW ${h.year} Hijriah`);
    } else if (h.month === 7 && h.day === 27) {
      add(ymd, `Isra Mikraj Nabi Muhammad SAW ${h.year} Hijriah`);
    } else if (h.month === 10 && h.day === 1) {
      add(ymd, `Hari Raya Idulfitri ${h.year} Hijriah`);
    } else if (h.month === 10 && h.day === 2) {
      add(ymd, `Hari Raya Idulfitri ${h.year} Hijriah (Hari Kedua)`);
    } else if (h.month === 12 && h.day === 10) {
      add(ymd, `Hari Raya Iduladha ${h.year} Hijriah`);
    }

    if (cursor.getUTCMonth() <= 1) {
      const c = getCalendarParts(chineseFmt, cursor);
      if (c.month === 1 && c.day === 1) {
        add(ymd, `Tahun Baru Imlek ${year + 551} Kongzili`);
      }
    }
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, names]) => ({
      date,
      name: names.join(' & ').slice(0, 120),
    }));
}

export function getIndonesiaHolidays(
  year: number,
  includeCutiBersama = false,
): { items: IndonesiaHolidayPreset[]; complete: boolean } {
  const preset = PRESETS_BY_YEAR[year];
  if (preset) {
    const items = includeCutiBersama ? preset : preset.filter((item) => !item.cutiBersama);
    return { items, complete: true };
  }
  return { items: computeDynamicIndonesiaHolidays(year), complete: false };
}
