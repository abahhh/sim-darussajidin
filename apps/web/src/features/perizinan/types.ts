export const TYPE_LABELS = { PULANG: 'Pulang', KELUAR: 'Keluar sementara', SAKIT: 'Sakit', KELUARGA: 'Keperluan keluarga', OTHER: 'Lainnya' } as const;
export const STATUS_LABELS = { PENDING: 'Menunggu', APPROVED: 'Disetujui', REJECTED: 'Ditolak', COMPLETED: 'Selesai', CANCELLED: 'Dibatalkan' } as const;
export type PermitType = keyof typeof TYPE_LABELS;
export type PermitStatus = keyof typeof STATUS_LABELS;
export type StudentOption = { id: string; name: string; nis: string | null };
export type Permit = {
  id: string; student: StudentOption; type: PermitType; status: PermitStatus; code: string; source: string;
  reason: string; destination: string | null; offCampus: boolean; startDate: string; endDate: string;
  departedAt: string | null; returnedAt: string | null; completedAt: string | null; rejectionNote: string | null; decidedAt: string | null;
};
export type PermitInput = { type: PermitType; reason: string; destination?: string; offCampus: boolean; startDate: string; endDate: string };
export const dateTime = (v: string | null) => v ? new Intl.DateTimeFormat('id-ID', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'}).format(new Date(v)) : '—';
export const isOverdue = (r: Permit) => r.status === 'APPROVED' && !!r.departedAt && !r.returnedAt && Date.parse(r.endDate) < Date.now();
