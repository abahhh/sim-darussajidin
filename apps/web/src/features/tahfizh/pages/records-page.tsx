import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { PaginationBar } from '@/components/pagination-bar';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { errorText } from '@/lib/error-text';
import { GRADE_LABELS, KIND_LABELS, rangeLabel, type TahfizhRecord } from '../types';
import { useTahfizhMutations, useTahfizhOptions, useTahfizhRecords } from '../hooks';
import { RecordDialog } from '../components/record-dialog';

export function Component() {
  const canCreate = usePermission('tahfizh.record.create');
  const canVoid = usePermission('tahfizh.record.void');
  const options = useTahfizhOptions();
  const [monthChoice, setMonthChoice] = useState('');
  const month = monthChoice || options.data?.today.slice(0, 7) || '';
  const [studentId, setStudentId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [creating, setCreating] = useState(false);
  const [voiding, setVoiding] = useState<TahfizhRecord | null>(null);
  const [reason, setReason] = useState('');
  const records = useTahfizhRecords(month, studentId, page, pageSize);
  const mutation = useTahfizhMutations();
  const columns = useMemo<DataTableColumn<TahfizhRecord>[]>(() => [
    { id: 'student', header: 'Santri', mobile: 'title', cell: (r) => r.student.name },
    { id: 'date', header: 'Tanggal', cell: (r) => formatDateId(r.date.slice(0, 10)) },
    { id: 'kind', header: 'Jenis', cell: (r) => KIND_LABELS[r.kind] },
    { id: 'range', header: 'Materi', cell: rangeLabel },
    { id: 'grade', header: 'Penilaian', cell: (r) => <Badge variant={r.voidedAt || r.grade === 'JAYYID' ? 'secondary' : 'default'}>{r.voidedAt ? 'Dibatalkan' : GRADE_LABELS[r.grade]}</Badge> },
    { id: 'staff', header: 'Pencatat', cell: (r) => r.recordedBy.name },
    { id: 'note', header: 'Catatan', cell: (r) => r.voidReason || r.note || '—' },
    { id: 'action', header: 'Aksi', cell: (r) => canVoid && !r.voidedAt ? <Button size="sm" variant="outline" onClick={() => { setVoiding(r); setReason(''); }}>Batalkan</Button> : '—' },
  ], [canVoid]);
  async function confirmVoid() {
    if (!voiding || !reason.trim()) return;
    try { await mutation.voidRecord.mutateAsync({ id: voiding.id, reason }); toast.success('Setoran dibatalkan'); setVoiding(null); }
    catch (e) { toast.error(errorText(e, 'Gagal membatalkan setoran')); }
  }

  return <div className="flex flex-col gap-6">
    <PageHeader title="Setoran Tahfizh" description="Tahsin Ummi, Ziyadah, Murojaah Baid dan Murojaah Qarib."/>
    <Card><CardContent className="flex flex-wrap items-end gap-3">
      <div className="space-y-1"><Label htmlFor="tahfizh-month">Bulan</Label><Input id="tahfizh-month" type="month" value={month} onChange={(e) => { setMonthChoice(e.target.value); setPage(1); }}/></div>
      <div className="min-w-56 flex-1 space-y-1"><Label htmlFor="tahfizh-filter">Santri</Label><SearchableSelect id="tahfizh-filter" value={studentId || 'all'} onValueChange={(v) => { setStudentId(v === 'all' ? '' : v); setPage(1); }} options={[{ value: 'all', label: 'Semua santri' }, ...(options.data?.students ?? []).map((s) => ({ value: s.id, label: s.name }))]}/></div>
      {canCreate && <Button disabled={!options.data} onClick={() => setCreating(true)}><Plus/> Tambah setoran</Button>}
    </CardContent></Card>
    {options.error && <p role="alert">{errorText(options.error, 'Gagal memuat pilihan santri')}</p>}
    <DataTable data={records.data?.data ?? []} columns={columns} getRowId={(r) => r.id} isLoading={records.isLoading || options.isLoading} error={records.error} onRetry={() => void records.refetch()} emptyMessage="Belum ada setoran pada bulan ini."/>
    <PaginationBar page={page} pageSize={pageSize} total={records.data?.meta.total ?? 0} onPageChange={setPage} onPageSizeChange={setPageSize}/>
    {creating && options.data && <RecordDialog today={options.data.today} students={options.data.students} close={() => setCreating(false)}/>}
    {voiding && <Dialog open onOpenChange={(open) => { if (!open && !mutation.voidRecord.isPending) setVoiding(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Batalkan setoran</DialogTitle></DialogHeader><p className="text-sm">Catatan tetap tersimpan dalam riwayat dan tidak dihitung sebagai capaian.</p><Label htmlFor="void-reason">Alasan pembatalan</Label><Input id="void-reason" value={reason} onChange={(e) => setReason(e.target.value)}/><DialogFooter><Button variant="outline" onClick={() => setVoiding(null)}>Kembali</Button><Button variant="destructive" disabled={!reason.trim() || mutation.voidRecord.isPending} onClick={() => void confirmVoid()}>Batalkan setoran</Button></DialogFooter></DialogContent>
    </Dialog>}
  </div>;
}
