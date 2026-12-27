import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, BookOpen, CalendarCheck2, ChevronLeft, ChevronRight, Target, Trophy } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { getPortalMe, portalKeys } from '../api';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { TahfizhPublishedReports } from '../components/tahfizh-published-reports';
import { softCard } from '../styles';

type WeekRecord = { present: number; absent: number; baid: number; qarib: number; ziyadah: number; achievedBlocks: number; attendance: number | null };
type Tahfizh = {
  month: string; today: string;
  halaqah: { name: string; isActive: boolean; musyrif: { name: string } } | null;
  totalBlocks: number | null; level: number | null;
  monthly: { recordCount: number; present: number; absent: number; attendance: number | null; targetBlocks: number | null; achievedBlocks: number | null; achievement: number | null; baid: number | null; qarib: number | null; ziyadah: number | null };
  weeks: { start: string; end: string; record: WeekRecord | null }[];
  exams: { testedPages: number; average: number | null; juz: { juz: number; count: number; average: number | null }[] };
};
const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const number = (v: number | null) => v === null ? '—' : fmt.format(v);
const pct = (v: number | null) => v === null ? '—' : number(v) + '%';
function blocks(v: number | null) {
  if (v === null) return 'Belum tersedia';
  return [[Math.floor(v / 80), 'juz'], [Math.floor(v % 80 / 8), 'lembar'], [v % 8, 'blok']]
    .filter(([n]) => n !== 0).map(([n, unit]) => n + ' ' + unit).join(' ') || '0 blok';
}
const monthLabel = (v: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(v + '-01T00:00:00Z'));
const shift = (v: string, n: number) => {
  const [y, m] = v.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1 + n, 1)).toISOString().slice(0, 7);
};
const short = (v: string) => v.slice(8, 10) + '/' + v.slice(5, 7);
function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="rounded-xl bg-muted/45 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p>{note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}</div>;
}
export function Component() {
  const [month, setMonth] = useState('');
  const me = useQuery({ queryKey: portalKeys.me, queryFn: getPortalMe, retry: false });
  const identity = me.data;
  const query = useQuery({
    queryKey: ['portal', 'tahfizh', identity?.school.id, identity?.student.id, month || 'current'],
    queryFn: () => api.get<Tahfizh>('/portal/tahfizh' + (month ? '?month=' + month : '')),
    enabled: !!identity && identity.modules.includes('tahfizh') && !identity.alumni && !identity.mustChangePassword,
    retry: false,
    gcTime: 0,
    refetchOnMount: 'always',
  });
  if (query.isError) return <Alert variant="destructive"><AlertCircle/><AlertDescription>{query.error.message || 'Gagal memuat Tahfizh'} <Button size="sm" variant="outline" onClick={() => void query.refetch()}>Coba lagi</Button></AlertDescription></Alert>;
  if (!query.data) return <div className="space-y-3"><Skeleton className="h-14 w-full rounded-xl"/><Skeleton className="h-40 w-full rounded-xl"/><Skeleton className="h-48 w-full rounded-xl"/></div>;
  const data = query.data;
  const m = data.monthly;
  const examJuz = data.exams.juz.filter(j => j.count > 0);
  return <div className="space-y-5">
    <PortalPageHeader title="Tahfizh" description="Pantau perkembangan hafalan, rekap halaqah dan hasil ujian."/>
    {identity&&<TahfizhPublishedReports key={identity.school.id+':'+identity.student.id} schoolId={identity.school.id} studentId={identity.student.id}/>}
    <div className="flex items-center justify-between rounded-xl bg-card p-1.5 ring-1 ring-border/50">
      <Button variant="ghost" size="icon" aria-label="Bulan sebelumnya" disabled={data.month === '2000-01'} onClick={() => setMonth(shift(data.month, -1))}><ChevronLeft className="size-4"/></Button>
      <span className="text-sm font-semibold">{monthLabel(data.month)}</span>
      <Button variant="ghost" size="icon" aria-label="Bulan berikutnya" disabled={data.month >= data.today.slice(0, 7)} onClick={() => setMonth(shift(data.month, 1))}><ChevronRight className="size-4"/></Button>
    </div>
    <Card className={softCard}><CardContent className="gap-3">
      <div className="flex items-center gap-2 text-primary"><BookOpen className="size-5" aria-hidden="true"/><span className="text-sm font-semibold">Hafalan hingga pekan tercatat</span></div>
      <div className="text-2xl font-bold text-primary">{blocks(data.totalBlocks)}</div>
      <div className="flex flex-wrap items-center gap-2">{data.totalBlocks !== null && <span className="text-xs text-muted-foreground">{number(data.totalBlocks)} blok</span>}{data.level !== null && <Badge>Tingkat {data.level}</Badge>}</div>
      {data.halaqah ? <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">{data.halaqah.name}{!data.halaqah.isActive && ' (Nonaktif)'}</div><p className="text-xs text-muted-foreground">Musyrif: {data.halaqah.musyrif.name} · halaqah saat ini</p></div> : <p className="text-xs text-muted-foreground">Belum terdaftar dalam halaqah.</p>}
    </CardContent></Card>
    <Card className={softCard}><CardContent>
      <h2 className="flex items-center gap-2 font-semibold"><Target className="size-5 text-primary" aria-hidden="true"/> Capaian bulan ini</h2>
      <div className="grid grid-cols-2 gap-2"><Metric label="Target" value={m.targetBlocks === null ? '—' : number(m.targetBlocks) + ' blok'} note={m.targetBlocks === 0 ? 'Tanpa target' : undefined}/><Metric label="Realisasi" value={m.achievedBlocks === null ? '—' : number(m.achievedBlocks) + ' blok'}/></div>
      <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Persentase target</span><span className="font-bold text-primary">{pct(m.achievement)}</span></div>
      {m.achievement !== null && <div role="progressbar" aria-label="Capaian target (visual maksimal 100%)" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, m.achievement)} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: Math.min(100, m.achievement) + '%' }}/></div>}
      {m.achievement !== null && m.achievement > 100 && <p className="text-xs text-primary">Alhamdulillah, capaian melebihi target.</p>}
    </CardContent></Card>
    <Card className={softCard}><CardContent>
      <h2 className="flex items-center gap-2 font-semibold"><CalendarCheck2 className="size-5 text-primary" aria-hidden="true"/> Kehadiran halaqah</h2>
      <div className="grid grid-cols-2 gap-2"><Metric label="Kehadiran" value={pct(m.attendance)}/><Metric label="Jumlah sesi tercatat" value={m.recordCount ? number(m.present + m.absent) : '—'}/><Metric label="Hadir" value={m.recordCount ? number(m.present) : '—'}/><Metric label="Tidak hadir" value={m.recordCount ? number(m.absent) : '—'}/></div>
      <h3 className="text-sm font-semibold">Jumlah setoran bulan ini</h3>
      <div className="grid grid-cols-3 gap-2"><Metric label="Baid" value={number(m.baid)}/><Metric label="Qarib" value={number(m.qarib)}/><Metric label="Ziyadah" value={number(m.ziyadah)}/></div>
    </CardContent></Card>
    <section className="space-y-2"><h2 className="font-semibold">Rekap pekanan</h2>
      {data.weeks.map((w, i) => <Card key={w.start} size="sm" className={softCard}><CardContent>
        <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">Pekan {i + 1} · {short(w.start)}–{short(w.end)}</span><Badge variant={w.record ? 'default' : 'outline'}>{w.record ? 'Tercatat' : 'Belum diisi'}</Badge></div>
        {w.record && <><div className="grid grid-cols-2 gap-2"><Metric label="Hadir / tidak hadir" value={w.record.present + ' / ' + w.record.absent}/><Metric label="Capaian" value={number(w.record.achievedBlocks) + ' blok'}/></div><p className="text-xs text-muted-foreground">Setoran: Baid {w.record.baid} · Qarib {w.record.qarib} · Ziyadah {w.record.ziyadah}</p></>}
      </CardContent></Card>)}
    </section>
    <Card className={softCard}><CardContent>
      <h2 className="flex items-center gap-2 font-semibold"><Trophy className="size-5 text-primary" aria-hidden="true"/> Ujian Tahfizh</h2>
      <p className="text-xs text-muted-foreground">Nilai kumulatif seluruh halaman yang telah diuji (tidak mengikuti filter bulan).</p>
      <div className="grid grid-cols-2 gap-2"><Metric label="Rata-rata" value={number(data.exams.average)}/><Metric label="Halaman diuji" value={number(data.exams.testedPages) + ' / 600'}/></div>
      {examJuz.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/50"><tr><th className="p-2 text-left">Juz</th><th className="p-2 text-right">Halaman</th><th className="p-2 text-right">Rata-rata</th></tr></thead><tbody>{examJuz.map(j => <tr key={j.juz} className="border-b"><td className="p-2">Juz {j.juz}</td><td className="p-2 text-right">{j.count}/20</td><td className="p-2 text-right font-semibold">{number(j.average)}</td></tr>)}</tbody></table></div> : <PortalEmpty compact icon={BookOpen} title="Belum ada nilai ujian"/>}
    </CardContent></Card>
    <p className="text-xs text-muted-foreground">Rekap yang belum diisi musyrif tidak dihitung sebagai absen atau nilai nol. 1 juz = 80 blok, 1 lembar = 8 blok.</p>
  </div>;
}
