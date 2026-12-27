import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CalendarCheck, ClipboardList, Target, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/searchable-select';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';

type Row = {
  student: { id: string; name: string; nis: string | null };
  halaqahId: string; target: number | null; achieved: number | null;
  present: number; absent: number; baid: number; qarib: number; ziyadah: number;
  weeks: number; latestRecorded: boolean; totalBlocks: number | null;
  attendance: number | null; achievement: number | null;
};
type Group = { id: string; name: string; musyrif: { name: string } };
type Dashboard = { today: string; month: string; latest: { start: string; end: string }; weekCount: number; groups: Group[]; students: Row[] };
const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const show = (v: number | null) => v === null ? '—' : fmt.format(v);
const pct = (v: number | null) => v === null ? '—' : show(v) + '%';
const ratio = (a: number, b: number) => b > 0 ? a * 100 / b : null;
const sum = (rows: Row[], f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0);
function blocks(v: number | null) {
  if (v === null) return '—';
  return [[Math.floor(v / 80), 'juz'], [Math.floor(v % 80 / 8), 'lembar'], [v % 8, 'blok']]
    .filter(([n]) => n !== 0).map(([n, unit]) => n + ' ' + unit).join(' ') || '0 blok';
}
function stats(rows: Row[]) {
  const recorded = rows.filter(r => r.weeks > 0);
  const comparable = rows.filter(r => r.achievement !== null);
  const present = sum(recorded, r => r.present);
  const absent = sum(recorded, r => r.absent);
  return {
    count: rows.length, recorded: recorded.length, latest: rows.filter(r => r.latestRecorded).length,
    achieved: recorded.length ? sum(recorded, r => r.achieved ?? 0) : null,
    attendance: ratio(present, present + absent),
    achievement: ratio(sum(comparable, r => r.achieved ?? 0), sum(comparable, r => r.target ?? 0)),
    met: comparable.filter(r => (r.achievement ?? 0) >= 100).length, comparable: comparable.length,
    baid: recorded.length ? sum(recorded, r => r.baid) : null,
    qarib: recorded.length ? sum(recorded, r => r.qarib) : null,
    ziyadah: recorded.length ? sum(recorded, r => r.ziyadah) : null,
  };
}
function Status({ v }: { v: number | null }) {
  return v === null ? <span className="text-muted-foreground">—</span> :
    <Badge variant={v >= 100 ? 'default' : 'secondary'}>{pct(v)}</Badge>;
}
function Metric({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof Users }) {
  return <Card><CardContent className="gap-2">
    <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground"><span>{label}</span><Icon className="size-5 text-primary" aria-hidden="true"/></div>
    <div className="text-2xl font-bold tabular-nums">{value}</div>
    <p className="text-xs text-muted-foreground">{detail}</p>
  </CardContent></Card>;
}
export function Component() {
  const [month, setMonth] = useState('');
  const [group, setGroup] = useState('all');
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['tahfizh', 'recaps', 'list', 'dashboard', month],
    queryFn: () => api.get<Dashboard>('/tahfizh/recaps/dashboard' + (month ? '?month=' + month : '')),
  });
  const data = query.data;
  const groups = data?.groups ?? [];
  const shownGroups = groups.filter(g => group === 'all' || group === g.id);
  const rows = (data?.students ?? []).filter(r => group === 'all' || group === r.halaqahId);
  const filtered = rows.filter(r => (r.student.name + ' ' + (r.student.nis ?? '')).toLowerCase().includes(search.trim().toLowerCase()));
  const s = stats(rows);
  const groupRows = shownGroups.map(g => ({ ...g, ...stats(rows.filter(r => r.halaqahId === g.id)) }));
  const columns: DataTableColumn<Row>[] = [
    { id: 'name', header: 'Santri', mobile: 'title', cell: r => <div>{r.student.name}<p className="text-xs text-muted-foreground">{groups.find(g => g.id === r.halaqahId)?.name ?? '—'}</p></div> },
    { id: 'attendance', header: 'Kehadiran', cell: r => pct(r.attendance) },
    { id: 'target', header: 'Target (blok)', cell: r => show(r.target) },
    { id: 'achieved', header: 'Capaian (blok)', cell: r => show(r.achieved) },
    { id: 'achievement', header: '% Target', cell: r => <Status v={r.achievement}/> },
    { id: 'total', header: 'Total hafalan', cell: r => blocks(r.totalBlocks) },
    { id: 'recap', header: 'Rekap pekan terakhir', cell: r => <Badge variant={r.latestRecorded ? 'default' : 'outline'}>{r.latestRecorded ? 'Sudah' : 'Belum'}</Badge> },
  ];
  return <div className="space-y-6">
    <PageHeader title="Dashboard Tahfizh" description="Pantau capaian hafalan, kehadiran dan kelengkapan rekap santri." actions={<Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>Muat ulang</Button>}/>
    <Card><CardContent><div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="dashboard-month">Bulan</Label><Input id="dashboard-month" type="month" value={month || data?.month || ''} max={data?.today.slice(0, 7)} onChange={e => setMonth(e.target.value)}/></div>
      <div className="space-y-1"><Label htmlFor="dashboard-group">Halaqah / musyrif</Label><SearchableSelect id="dashboard-group" value={group} onValueChange={setGroup} options={[{ value: 'all', label: 'Semua halaqah' }, ...groups.map(g => ({ value: g.id, label: g.name, description: g.musyrif.name }))]}/></div>
    </div></CardContent></Card>
    {query.isLoading && <p role="status" className="text-sm text-muted-foreground">Memuat dashboard…</p>}
    {query.isError && <p role="alert" className="text-destructive">{errorText(query.error, 'Gagal memuat dashboard Tahfizh')}</p>}
    {data && !query.isError && <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric label="Santri aktif" value={show(s.count)} detail={shownGroups.length + ' halaqah aktif'} icon={Users}/>
        <Metric label="Kehadiran tercatat" value={pct(s.attendance)} detail={s.recorded + ' santri sudah memiliki rekap bulan ini'} icon={CalendarCheck}/>
        <Metric label="Capaian hafalan baru" value={show(s.achieved)} detail={s.achieved === null ? 'Belum ada rekap' : 'blok · ' + blocks(s.achieved)} icon={BookOpen}/>
        <Metric label="Realisasi target" value={pct(s.achievement)} detail={s.met + ' dari ' + s.comparable + ' santri dengan data target dan capaian mencapai target'} icon={Target}/>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Setoran Baid" value={show(s.baid)} detail="Jumlah setoran bulan ini" icon={BookOpen}/>
        <Metric label="Setoran Qarib" value={show(s.qarib)} detail="Jumlah setoran bulan ini" icon={BookOpen}/>
        <Metric label="Setoran Ziyadah" value={show(s.ziyadah)} detail="Jumlah setoran bulan ini" icon={BookOpen}/>
        <Metric label="Rekap pekan terakhir" value={s.latest + ' / ' + s.count} detail={data.latest.start + ' – ' + data.latest.end} icon={ClipboardList}/>
      </div>
      <Card><CardContent className="space-y-2">
        <h2 className="text-lg font-semibold">Ringkasan halaqah</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[660px] text-sm">
          <thead className="bg-muted/50"><tr>{['Halaqah / musyrif', 'Santri', 'Hadir', 'Capaian (blok)', '% Target', 'Rekap pekan terakhir'].map(h => <th key={h} className="p-3 text-left">{h}</th>)}</tr></thead>
          <tbody>{groupRows.map(g => <tr key={g.id} className="border-b">
            <td className="p-3 font-medium">{g.name}<p className="text-xs font-normal text-muted-foreground">{g.musyrif.name}</p></td>
            <td className="p-3">{g.count}</td><td className="p-3">{pct(g.attendance)}</td><td className="p-3">{show(g.achieved)}</td><td className="p-3"><Status v={g.achievement}/></td><td className="p-3">{g.latest} / {g.count}</td>
          </tr>)}</tbody>
        </table></div>
        {!groupRows.length && <p className="text-sm text-muted-foreground">Belum ada halaqah aktif.</p>}
      </CardContent></Card>
      <section className="space-y-3"><div className="flex flex-wrap items-end justify-between gap-2"><h2 className="text-lg font-semibold">Perkembangan santri</h2><div className="space-y-1"><Label htmlFor="dashboard-search">Cari santri</Label><Input id="dashboard-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Nama / NIS"/></div></div>
        <DataTable data={filtered} columns={columns} getRowId={r => r.student.id} isLoading={false} emptyMessage="Belum ada santri pada pilihan ini."/>
      </section>
      <p className="text-xs text-muted-foreground">Ringkasan menggunakan anggota halaqah yang aktif saat ini. Kehadiran = total hadir ÷ total sesi tercatat; capaian target = total realisasi ÷ total target santri yang memiliki data keduanya. Nilai dapat melebihi 100%. Rekap yang belum diisi tidak dianggap absen atau nol. Pencarian hanya memfilter tabel santri.</p>
    </>}
  </div>;
}
