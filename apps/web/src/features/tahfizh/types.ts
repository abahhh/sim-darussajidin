export const KIND_LABELS = {
  TAHSIN: 'Tahsin',
  ZIYADAH: 'Ziyadah',
  MUROJAAH_BAID: 'Murojaah Baid',
  MUROJAAH_QARIB: 'Murojaah Qarib',
} as const;
export type Kind = keyof typeof KIND_LABELS;
export type Grade = 'JAYYID' | 'MUMTAZ';
export const GRADE_LABELS: Record<Grade, string> = { JAYYID: 'ج — Jayyid (ulangi)', MUMTAZ: 'مز — Mumtaz' };

export type StudentOption = { id: string; name: string; nis: string };
export type RecordInput = {
  studentId: string; date: string; kind: Kind; grade: Grade;
  volume?: string; pageFrom?: number; pageTo?: number; blockFrom?: number; blockTo?: number;
  surah?: string; ayahFrom?: number; ayahTo?: number; note?: string;
};
export type TahfizhRecord = Omit<RecordInput, 'note'> & {
  id: string; student: StudentOption; recordedBy: { name: string };
  note: string | null; startBlock: number | null; endBlock: number | null;
  voidedAt: string | null; voidReason: string | null;
};
export const rangeLabel = (r: TahfizhRecord): string => {
  if (r.kind === 'MUROJAAH_QARIB') return `${r.surah} : ${r.ayahFrom}–${r.ayahTo}`;
  if (r.kind === 'ZIYADAH') {
    const count = (r.endBlock ?? 0) - (r.startBlock ?? 1) + 1;
    return `Hal. ${r.pageFrom} blok ${r.blockFrom} – hal. ${r.pageTo} blok ${r.blockTo} (${count} blok)`;
  }
  return `${r.kind === 'TAHSIN' ? 'Ummi ' + r.volume + ' · ' : ''}Hal. ${r.pageFrom}–${r.pageTo}`;
};
