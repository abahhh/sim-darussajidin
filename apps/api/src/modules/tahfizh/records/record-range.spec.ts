import { recordRange } from './record-range.js';
import type { CreateRecordDto } from './dto/records.dto.js';
const base: CreateRecordDto = { studentId: 'student', date: '2026-12-25', kind: 'ZIYADAH', grade: 'MUMTAZ' };

describe('Tahfizh record range', () => {
  it('counts four blocks per page, including page boundaries', () => {
    expect(recordRange({ ...base, pageFrom: 1, pageTo: 2, blockFrom: 4, blockTo: 2 })).toMatchObject({ startBlock: 4, endBlock: 6 });
  });
  it('rejects backwards block intervals', () => {
    expect(() => recordRange({ ...base, pageFrom: 1, pageTo: 1, blockFrom: 4, blockTo: 1 })).toThrow();
  });
  it('accepts Baid in pages without blocks', () => {
    expect(recordRange({ ...base, kind: 'MUROJAAH_BAID', pageFrom: 2, pageTo: 5 })).toEqual({ pageFrom: 2, pageTo: 5 });
  });
  it('requires Tahsin volume and valid page range', () => {
    expect(() => recordRange({ ...base, kind: 'TAHSIN', pageFrom: 1, pageTo: 1 })).toThrow();
    expect(recordRange({ ...base, kind: 'TAHSIN', volume: 'Jilid 2', pageFrom: 1, pageTo: 1 })).toEqual({ volume: 'Jilid 2', pageFrom: 1, pageTo: 1 });
  });
  it('requires a valid Qarib surah/ayah interval', () => {
    expect(recordRange({ ...base, kind: 'MUROJAAH_QARIB', surah: 'Al-Baqarah', ayahFrom: 1, ayahTo: 5 })).toEqual({ surah: 'Al-Baqarah', ayahFrom: 1, ayahTo: 5 });
    expect(() => recordRange({ ...base, kind: 'MUROJAAH_QARIB', surah: 'Al-Baqarah', ayahFrom: 5, ayahTo: 1 })).toThrow();
  });
});
