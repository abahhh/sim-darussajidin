import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/page-header';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';

const path = '/tahfizh/recaps';
const key = ['tahfizh', 'recaps'];
const counts = [
  ['present', 'Hadir halaqah'], ['absent', 'Tidak hadir halaqah'],
  ['baid', 'Jumlah setoran Baid'], ['qarib', 'Jumlah setoran Qarib'],
  ['ziyadah', 'Jumlah setoran Ziyadah'], ['achievedBlocks', 'Capaian pekan ini (blok)'],
] as const;
type Count = (typeof counts)[number][0];
type Weekly = Record<Count, number> & { halaqahId: string; halaqah: { name: string } };
type RecapRow = {
  student: { id: string; name: string; nis: string | null };
  canEdit: boolean; recapDisabledReason: string | null; targetDisabledReason: string | null; baselineMonth: string | null; initialBlocks: number | null; targetBlocks: number | null;
  record: Weekly | null; attendancePercent: number | null; monthlyAttendancePercent: number | null;
  monthlyBlocks: number | null; targetPercent: number | null; totalBlocks: number | null;
};
type Period = { start: string; end: string };
type Options = { today: string; month: string; periods: Period[]; groups: { id: string; name: string; isActive: boolean; musyrif: { name: string } }[] };
type Recaps = { group: { id: string; name: string; isActive: boolean }; month: string; period: Period; rows: RecapRow[] };

const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const pct = (v: number | null) => v === null ? '—' : fmt.format(v) + '%';
function formatBlocks(v: number | null) {
  if (v === null) return 'Belum diatur';
  if (v === 0) return '0 blok';
  return [[Math.floor(v / 80), 'juz'], [Math.floor(v % 80 / 8), 'lembar'], [v % 8, 'blok']]
    .filter(([n]) => n !== 0).map(([n, unit]) => n + ' ' + unit).join(' ');
}
function periodLabel(p: Period, i: number) {
  const local = (v: string) => v.slice(8, 10) + '/' + v.slice(5, 7);
  return 'Pekan ' + (i + 1) + ' (' + local(p.start) + '–' + local(p.end) + ')';
}
const valid = (s: string, max: number) => /^\d+$/.test(s) && Number(s) <= max;

function BlockInput({ id, label, value, change }: { id: string; label: string; value: string; change: (v: string) => void }) {
  return <div className="space-y-1">
    <Label htmlFor={id}>{label} (blok)</Label>
    <Input id={id} type="number" inputMode="numeric" min={0} max={2400} step={1} required value={value} onChange={(e) => change(e.target.value)} placeholder="Masukkan jumlah blok"/>
    <p className="text-xs text-muted-foreground">{valid(value,2400) ? formatBlocks(Number(value)) : '1 juz = 80 blok; 1 lembar = 8 blok'}</p>
  </div>;
}
function TargetDialog({ row, month, groupId, close }: { row: RecapRow; month: string; groupId: string; close: () => void }) {
  const client = useQueryClient();
  const [initial, setInitial] = useState(row.initialBlocks === null ? '' : String(row.initialBlocks));
  const [target, setTarget] = useState(row.targetBlocks === null ? '' : String(row.targetBlocks));
  const ready = valid(initial,2400) && valid(target,2400);
  const save = useMutation({
    mutationFn: () => api.put(path + '/' + row.student.id + '/target', { halaqahId: groupId, month, initialBlocks: Number(initial), targetBlocks: Number(target) }),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: [...key, 'list'] }); toast.success('Hafalan awal dan target tersimpan'); close(); },
    onError: (e) => toast.error(errorText(e, 'Gagal menyimpan target')),
  });
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) close(); }}>
    <DialogContent><DialogHeader><DialogTitle>Hafalan awal & target</DialogTitle><DialogDescription>{row.student.name} · {month}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ready && !save.isPending) save.mutate(); }}>
        <BlockInput id="initial" label={'Hafalan awal sebelum ' + (row.baselineMonth ?? month)} value={initial} change={setInitial}/>
        <p className="text-xs text-muted-foreground">Isi hafalan sebelum awal bulan pertama rekap. Perubahan hafalan awal mengubah total semua pekan setelah bulan tersebut, bukan capaian bulanan.</p>
        <BlockInput id="target" label={'Target Ziyadah bulan ' + month} value={target} change={setTarget}/>
        <p className="text-xs text-muted-foreground">Target 0 berarti tidak ada target; persentase tidak dihitung.</p>
        <DialogFooter><Button type="button" variant="outline" onClick={close} disabled={save.isPending}>Batal</Button><Button type="submit" disabled={!ready || save.isPending}>Simpan</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
function RecapDialog({ row, month, week, groupId, close }: { row: RecapRow; month: string; week: number; groupId: string; close: () => void }) {
  const client = useQueryClient();
  const [values, setValues] = useState(() => Object.fromEntries(counts.map(([k]) => [k, row.record ? String(row.record[k]) : ''])) as Record<Count, string>);
  const [initial, setInitial] = useState('');
  const [target, setTarget] = useState('');
  const needsInitial = row.initialBlocks === null;
  const needsTarget = row.targetBlocks === null;
  const ready = counts.every(([k]) => valid(values[k], k === 'achievedBlocks' ? 2400 : 1000))
    && (!needsInitial || valid(initial,2400)) && (!needsTarget || valid(target,2400));
  const save = useMutation({
    mutationFn: () => api.put(path + '/' + row.student.id, { month, week, halaqahId: groupId, ...Object.fromEntries(counts.map(([k]) => [k, Number(values[k])])),
      ...(needsInitial ? { initialBlocks: Number(initial) } : {}),
      ...(needsTarget ? { targetBlocks: Number(target) } : {}),
    }),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: [...key, 'list'] }); toast.success('Rekap pekanan tersimpan'); close(); },
    onError: (e) => toast.error(errorText(e, 'Gagal menyimpan rekap')),
  });
  const sessions = Number(values.present) + Number(values.absent);
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) close(); }}>
    <DialogContent className="sm:max-w-xl"><DialogHeader><DialogTitle>Input rekap pekanan</DialogTitle><DialogDescription>{row.student.name} · Pekan {week}, {month}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ready && !save.isPending) save.mutate(); }}>
        {(needsInitial || needsTarget) && <div className="space-y-3 rounded-md border p-3">
          {needsInitial && <BlockInput id="recap-initial" label={'Hafalan awal sebelum ' + month} value={initial} change={setInitial}/>}
          {needsTarget && <BlockInput id="recap-target" label={'Target bulanan ' + month} value={target} change={setTarget}/>}
          <p className="text-xs text-muted-foreground">Hafalan awal diisi satu kali; target diisi setiap bulan. Target 0 berarti tidak ada target.</p>
        </div>}
        <div className="grid grid-cols-2 gap-3">
          {counts.map(([k,label]) => <div key={k} className="space-y-1"><Label htmlFor={k}>{label}</Label><Input id={k} type="number" min={0} max={k === 'achievedBlocks' ? 2400 : 1000} step={1} required value={values[k]} onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}/></div>)}
        </div>
        <div className="rounded-md border p-3 text-sm space-y-1"><p>Jumlah sesi: {sessions || 0} · Kehadiran: {valid(values.present,1000) && valid(values.absent,1000) && sessions ? pct(Number(values.present) * 100 / sessions) : '—'}</p><p>Capaian baru: {valid(values.achievedBlocks,2400) ? formatBlocks(Number(values.achievedBlocks)) : '—'}</p></div>
        <p className="text-xs text-muted-foreground">Input jumlah setoran dan hanya blok hafalan baru yang telah lulus. Isikan 0 jika memang tidak ada.</p>
        <DialogFooter><Button type="button" variant="outline" onClick={close} disabled={save.isPending}>Batal</Button><Button type="submit" disabled={!ready || save.isPending}>Simpan rekap</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
export function Component() {
  const canManage = usePermission('tahfizh.recap.manage');
  const [monthChoice, setMonthChoice] = useState('');
  const [groupChoice, setGroupChoice] = useState('');
  const [weekChoice, setWeekChoice] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ row: RecapRow; type: 'target' | 'recap'; month: string; week: number; groupId: string } | null>(null);
  const options = useQuery({ queryKey: [...key, 'options', monthChoice], queryFn: () => api.get<Options>(path+'/options'+(monthChoice ? '?month='+monthChoice : '')) });
  const month = options.data?.month ?? monthChoice;
  const periods = options.data?.periods ?? [];
  const current = periods.findIndex((p) => !!options.data && p.start <= options.data.today && p.end >= options.data.today);
  const week = weekChoice ?? (current >= 0 ? current + 1 : 1);
  const groupId = groupChoice || options.data?.groups[0]?.id || '';
  const period = periods[week-1];
  const query = useQuery({
    queryKey: [...key, 'list', month, week, groupId],
    queryFn: () => api.get<Recaps>(path+'?'+new URLSearchParams({ month, week: String(week), halaqahId: groupId })),
    enabled: !!(period && groupId && month),
  });
  const rows = (query.data?.rows ?? []).filter((r) => (r.student.name+' '+(r.student.nis ?? '')).toLowerCase().includes(search.trim().toLowerCase()));
  const begin = (row: RecapRow, type: 'recap' | 'target') => {
    setEditing({ row, type, month, week, groupId });
  };
  const recapAction = (row: RecapRow) => {
    const reason = !canManage ? 'Tidak memiliki izin mengelola rekap' : row.recapDisabledReason ?? (!row.canEdit ? 'Rekap tidak dapat diubah pada periode ini' : period && period.start > (options.data?.today ?? '') ? 'Pekan belum dimulai' : null);
    return <div className="space-y-1">
      <Button size="sm" variant="outline" type="button" disabled={!!reason} onClick={() => begin(row,'recap')}>{row.record ? 'Ubah rekap' : 'Isi rekap'}</Button>
      {reason && <p className="text-xs text-muted-foreground">{reason}</p>}
    </div>;
  };
  const targetAction = (row: RecapRow) => {
    const reason = !canManage ? 'Tidak memiliki izin mengelola rekap' : row.targetDisabledReason ?? (!row.canEdit ? 'Target tidak dapat diubah pada periode ini' : null);
    return <div className="space-y-1"><Button size="sm" variant="outline" type="button" disabled={!!reason} onClick={() => begin(row,'target')}>Atur target</Button>{reason && <p className="text-xs text-muted-foreground">{reason}</p>}</div>;
  };
  const attendanceColumns: DataTableColumn<RecapRow>[] = [
    { id: 'name', header: 'Santri', mobile: 'title', cell: (r) => r.student.name },
    { id: 'action', header: 'Aksi', mobile: 'actions', hideable: false, cell: recapAction },
    { id: 'sessions', header: 'Jumlah halaqah', cell: (r) => r.record ? r.record.present+r.record.absent : '—' },
    { id: 'present', header: 'Hadir', cell: (r) => r.record?.present ?? '—' },
    { id: 'absent', header: 'Tidak hadir', cell: (r) => r.record?.absent ?? '—' },
    { id: 'attendance', header: '% Hadir pekan ini', cell: (r) => pct(r.attendancePercent) },
    { id: 'baid', header: 'Baid', cell: (r) => r.record?.baid ?? '—' },
    { id: 'qarib', header: 'Qarib', cell: (r) => r.record?.qarib ?? '—' },
    { id: 'ziyadah', header: 'Ziyadah', cell: (r) => r.record?.ziyadah ?? '—' },
  ];
  const achievementColumns: DataTableColumn<RecapRow>[] = [
    { id: 'name', header: 'Santri', mobile: 'title', cell: (r) => r.student.name },
    { id: 'action', header: 'Aksi', mobile: 'actions', hideable: false, cell: (r) => <div className="flex flex-wrap gap-2">{recapAction(r)}{targetAction(r)}</div> },
    { id: 'initial', header: 'Hafalan awal (blok)', cell: (r) => r.initialBlocks === null ? 'Belum diatur' : <div>{fmt.format(r.initialBlocks)}<p className="text-xs text-muted-foreground">{formatBlocks(r.initialBlocks)}</p></div> },
    { id: 'total', header: 'Total hafalan', cell: (r) => <div><span className="font-medium">{formatBlocks(r.totalBlocks)}</span>{r.totalBlocks !== null && <p className="text-xs text-muted-foreground">{fmt.format(r.totalBlocks)} blok</p>}</div> },
    { id: 'target', header: 'Target bulanan (blok)', cell: (r) => r.targetBlocks === null ? 'Belum diatur' : <div>{fmt.format(r.targetBlocks)}<p className="text-xs text-muted-foreground">{formatBlocks(r.targetBlocks)}</p></div> },
    { id: 'week', header: 'Capaian pekan (blok)', cell: (r) => r.record?.achievedBlocks ?? '—' },
    { id: 'month', header: 'Capaian bulan (blok)', cell: (r) => r.monthlyBlocks ?? '—' },
    { id: 'percent', header: '% Target bulanan', cell: (r) => r.targetPercent === null ? '—' : <Badge variant={r.targetPercent >= 100 ? 'default' : 'secondary'}>{pct(r.targetPercent)}</Badge> },
    { id: 'attendance', header: '% Hadir bulanan', cell: (r) => pct(r.monthlyAttendancePercent) },
  ];
  return <div className="space-y-6">
    <PageHeader title="Rekapitulasi Tahfizh" description="Rekap pekanan kehadiran, jumlah setoran dan capaian hafalan santri."/>
    <Card><CardContent className="overflow-x-auto">
      <div className="grid min-w-[564px] grid-cols-[minmax(125px,1fr)_minmax(140px,1.15fr)_minmax(170px,1.6fr)_minmax(105px,1fr)] items-end gap-2 lg:gap-3">
      <div className="min-w-0 space-y-1"><Label htmlFor="recap-month">Bulan</Label><Input id="recap-month" className="w-full min-w-0" type="month" value={monthChoice || month} onChange={(e) => { setMonthChoice(e.target.value); setWeekChoice(null); }}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="recap-week">Pekan</Label><SearchableSelect id="recap-week" value={String(week)} onValueChange={(v) => setWeekChoice(Number(v))} options={periods.map((p,i)=>({value:String(i+1),label:periodLabel(p,i)}))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="recap-group">Halaqah / musyrif</Label><SearchableSelect id="recap-group" value={groupId} onValueChange={setGroupChoice} placeholder="Pilih halaqah" options={(options.data?.groups ?? []).map((g) => ({ value:g.id, label:g.name, description:g.musyrif.name+(g.isActive?'':' · Nonaktif') }))}/></div>
      <div className="min-w-0 space-y-1"><Label htmlFor="recap-search">Cari santri</Label><Input id="recap-search" className="w-full min-w-0" placeholder="Nama / NIS" value={search} onChange={(e)=>setSearch(e.target.value)}/></div>
      </div>
    </CardContent></Card>
    {options.error && <p role="alert">{errorText(options.error, 'Gagal memuat pilihan rekap')} <Button size="sm" variant="outline" onClick={()=>void options.refetch()}>Coba lagi</Button></p>}
    {!groupId && options.data && <p className="text-sm text-muted-foreground">Buat halaqah dan tambahkan anggota terlebih dahulu.</p>}
    {groupId && <><section className="space-y-2"><h2 className="text-lg font-semibold">Rekap kehadiran pekanan</h2><DataTable data={rows} columns={attendanceColumns} getRowId={(r)=>r.student.id} isLoading={query.isLoading} error={query.error} onRetry={()=>void query.refetch()} emptyMessage="Belum ada santri di halaqah ini."/></section>
    <section className="space-y-2"><h2 className="text-lg font-semibold">Rekap capaian hafalan</h2><p className="text-sm text-muted-foreground">Total dan persentase dihitung sampai akhir pekan terpilih. Hafalan awal dan target dapat langsung diisi dari formulir rekap pertama.</p><DataTable data={rows} columns={achievementColumns} getRowId={(r)=>r.student.id} isLoading={query.isLoading} error={query.error} onRetry={()=>void query.refetch()} emptyMessage="Belum ada santri di halaqah ini."/></section></>}
    {editing?.type === 'target' && <TargetDialog {...editing} close={()=>setEditing(null)}/>}
    {editing?.type === 'recap' && <RecapDialog {...editing} close={()=>setEditing(null)}/>}
  </div>;
}
