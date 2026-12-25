import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createRecord, getOptions, getRecords, voidRecord } from './api';
const KEY = ['tahfizh'] as const;

export const useTahfizhOptions = () => useQuery({ queryKey: [...KEY, 'options'], queryFn: getOptions });
export const useTahfizhRecords = (month: string, studentId: string, page: number, pageSize: number) =>
  useQuery({ queryKey: [...KEY, 'records', month, studentId, page, pageSize], queryFn: () => getRecords(month, studentId, page, pageSize), enabled: !!month });
export function useTahfizhMutations() {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries({ queryKey: [...KEY, 'records'] });
  return {
    create: useMutation({ mutationFn: createRecord, onSuccess }),
    voidRecord: useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => voidRecord(id, reason), onSuccess }),
  };
}
