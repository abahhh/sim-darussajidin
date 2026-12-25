import { api } from '@/lib/api';
import type { RecordInput, StudentOption, TahfizhRecord } from './types';

export const getOptions = () => api.get<{ students: StudentOption[]; today: string }>('/tahfizh/options');
export const getRecords = (month: string, studentId: string, page: number, pageSize: number) => {
  const query = new URLSearchParams({ month, page: String(page), pageSize: String(pageSize) });
  if (studentId) query.set('studentId', studentId);
  return api.get<{ data: TahfizhRecord[]; meta: { total: number; page: number; pageSize: number } }>(`/tahfizh/records?${query}`);
};
export const createRecord = (data: RecordInput) => api.post('/tahfizh/records', data);
export const voidRecord = (id: string, reason: string) => api.post(`/tahfizh/records/${id}/void`, { reason });
