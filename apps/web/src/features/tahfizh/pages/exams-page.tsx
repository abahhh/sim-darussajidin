import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';

const path = '/tahfizh/exams';
const key = ['tahfizh', 'exams'];
const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const valid = (v: string) => /^\d+$/.test(v) && Number(v) <= 100;
type Summary = { count: number; sum: number; average: number | null };
type Exam = { juz: number; pages: { page: number; score: number | null }[]; juzSummary: Summary; overall: Summary; juzSummaries: (Summary & { juz: number })[] };
type Student = { id: string; name: string; nis: string | null };
type Options = { groups: { id: string; name: string; musyrif: { name: string }; students: Student[] }[] };
const juzOptions = Array.from({ length: 30 }, (_, i) => ({ value: String(i + 1), label: 'Juz ' + (i + 1) }));
const average = (sum: number, count: number) => count ? Math.round(sum * 100 / count) / 100 : null;
const show = (value: number | null) => value === null ? '—' : fmt.format(value);
const toDraft = (data: Exam): Record<number, string> => Object.fromEntries(data.pages.map(({ page, score }) => [page, score === null ? '' : String(score)]));

function ExamEditor({ initial, student, groupId, canManage, setDirty, setBusy, changeJuz, reload }: {
  initial: Exam; student: Student; groupId: string; canManage: boolean;
  setDirty: (v: boolean) => void; setBusy: (v: boolean) => void;
  changeJuz: (juz: number) => void; reload: () => void;
}) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const dirty = saved.pages.some(({ page, score }) => draft[page] === '' ? score !== null : !valid(draft[page]!) || Number(draft[page]) !== score);
  const invalid = saved.pages.some(({ page, score }) => draft[page] === '' ? score !== null : !valid(draft[page]!));
  const values = saved.pages.flatMap(({ page }) => valid(draft[page]!) ? [Number(draft[page])] : []);
  const sum = values.reduce((a, b) => a + b, 0);
  const count = values.length;
  const overallCount = saved.overall.count - saved.juzSummary.count + count;
  const overallSum = saved.overall.sum - saved.juzSummary.sum + sum;
  const save = useMutation({
    mutationFn: () => api.put<Exam>(path + '/' + student.id, {
      halaqahId: groupId, juz: saved.juz,
      scores: saved.pages.flatMap(({ page, score }) =>
        valid(draft[page]!) && Number(draft[page]) !== score
          ? [{ page, score: Number(draft[page]), previousScore: score }] : []),
    }),
    onMutate: () => setBusy(true),
    onSuccess: (data) => {
      qc.setQueryData([...key, 'list', groupId, student.id, saved.juz], data);
      setSaved(data); setDraft(toDraft(data)); setDirty(false);
      qc.removeQueries({ queryKey: [...key, 'list'], type: 'inactive' });
      toast.success('Nilai ujian tersimpan');
    },
    onError: (error) => toast.error(errorText(error, 'Gagal menyimpan nilai')),
    onSettled: () => setBusy(false),
  });
  function update(page: number, value: string) {
    const next: Record<number, string> = { ...draft, [page]: value };
    setDraft(next);
    setDirty(saved.pages.some((p) => next[p.page] === '' ? p.score !== null : !valid(next[p.page]!) || Number(next[p.page]) !== p.score));
  }
  return <div className="space-y-4">
    <Card><CardContent className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">{student.name} · Juz {saved.juz}</h2><p className="text-sm text-muted-foreground">Halaman {saved.pages[0]?.page}–{saved.pages.at(-1)?.page}</p></div>
        {dirty && <span className="text-sm text-muted-foreground">Perubahan belum disimpan</span>}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Rata-rata juz', invalid ? '—' : show(average(sum, count))],
          ['Halaman diuji (juz)', count + ' / 20'],
          ['Rata-rata kumulatif', invalid ? '—' : show(average(overallSum, overallCount))],
          ['Total halaman diuji', overallCount + ' / 600'],
        ].map(([label, value]) => <div key={label} className="rounded-lg border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>)}
      </div>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (canManage && dirty && !invalid && !save.isPending) save.mutate(); }}>
        <p className="text-sm text-muted-foreground">Isi nilai 0–100 per halaman. Kosong berarti belum diuji. Rata-rata diperbarui saat nilai diisi; simpan untuk mencatatnya.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {[saved.pages.slice(0, 10), saved.pages.slice(10)].map((pages, index) => <div key={index} className="overflow-hidden rounded-lg border">
            <div className="grid grid-cols-[1fr_1fr] items-center gap-3 bg-muted/50 px-4 py-2 text-sm font-medium"><span>Halaman</span><span>Nilai (0–100)</span></div>
            {pages.map(({ page, score }) => <div key={page} className="grid grid-cols-[1fr_1fr] items-center gap-3 border-t px-4 py-1.5">
              <Label htmlFor={'exam-page-' + page}>Halaman {page}</Label>
              <Input id={'exam-page-' + page} type="number" inputMode="numeric" min={0} max={100} step={1}
                className="h-9 w-full tabular-nums" placeholder="—" disabled={!canManage || save.isPending}
                aria-invalid={draft[page] === '' ? score !== null : !valid(draft[page]!)}
                value={draft[page]} onChange={(e) => update(page, e.target.value)}/>
            </div>)}
          </div>)}
        </div>
        {invalid && <p role="alert" className="text-sm text-destructive">Nilai harus berupa bilangan bulat 0–100. Nilai yang sudah tersimpan tidak boleh dikosongkan; isi nilai koreksi.</p>}
        {save.error && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">{errorText(save.error, 'Gagal menyimpan nilai')}<Button type="button" size="sm" variant="outline" onClick={reload}>Muat ulang nilai</Button></div>}
        {canManage && <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={!dirty || save.isPending} onClick={() => { setDraft(toDraft(saved)); setDirty(false); }}>Batal perubahan</Button>
          <Button type="submit" disabled={!dirty || invalid || save.isPending}><Save className="mr-1 size-4"/>{save.isPending ? 'Menyimpan...' : 'Simpan nilai'}</Button>
        </div>}
      </form>
    </CardContent></Card>
    <Card><CardContent className="space-y-3">
      <h2 className="text-lg font-semibold">Rekap nilai per juz</h2>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-10">
        {saved.juzSummaries.map((item) => <button key={item.juz} type="button" disabled={save.isPending} onClick={() => changeJuz(item.juz)}
          aria-pressed={item.juz === saved.juz} className={'rounded-md border p-2 text-left text-sm transition-colors hover:bg-muted ' + (item.juz === saved.juz ? 'border-primary bg-primary/5' : '')}>
          <p className="font-medium">Juz {item.juz}</p><p className="text-lg font-semibold tabular-nums">{show(item.average)}</p>
          <p className="text-xs text-muted-foreground">{item.count}/20 halaman</p>
        </button>)}
      </div>
      <p className="text-xs text-muted-foreground">Rekap per juz menampilkan nilai tersimpan.</p>
    </CardContent></Card>
  </div>;
}

export function Component() {
  const canManage = usePermission('tahfizh.exam.manage');
  const [groupId, setGroupId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [juz, setJuz] = useState(1);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const options = useQuery({ queryKey: [...key, 'options'], queryFn: () => api.get<Options>(path + '/options') });
  const group = options.data?.groups.find((g) => g.id === groupId);
  const student = group?.students.find((s) => s.id === studentId);
  const query = useQuery({
    queryKey: [...key, 'list', groupId, studentId, juz],
    queryFn: () => api.get<Exam>(path + '?' + new URLSearchParams({ halaqahId: groupId, studentId, juz: String(juz) })),
    enabled: !!(group && student),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  function switchSelection(change: () => void) {
    if (busy || (dirty && !window.confirm('Perubahan nilai belum disimpan. Buang perubahan?'))) return;
    setDirty(false); change();
  }
  const changeJuz = (next: number) => { if (next !== juz) switchSelection(() => setJuz(next)); };
  const reload = () => {
    if (busy || (dirty && !window.confirm('Muat ulang dan buang perubahan nilai?'))) return;
    setBusy(true);
    void query.refetch().then((r) => {
      if (r.isSuccess) { setDirty(false); setRevision((n) => n + 1); }
      else toast.error('Gagal memuat ulang nilai');
    }).finally(() => setBusy(false));
  };

  return <div className="space-y-6">
    <PageHeader title="Ujian Tahfizh" description="Input nilai ujian per halaman dan pantau rata-rata hafalan tiap juz."/>
    <Card><CardContent className="overflow-x-auto">
      <div className="grid min-w-[480px] grid-cols-[minmax(150px,1fr)_minmax(180px,1.3fr)_minmax(100px,0.7fr)] items-end gap-3">
        <div className="min-w-0 space-y-1"><Label htmlFor="exam-halaqah">Halaqah / musyrif</Label><SearchableSelect id="exam-halaqah" value={groupId} disabled={busy} placeholder="Pilih halaqah" onValueChange={(id) => { if (id !== groupId) switchSelection(() => { setGroupId(id); setStudentId(''); }); }} options={(options.data?.groups ?? []).map((g) => ({ value: g.id, label: g.name, description: g.musyrif.name }))}/></div>
        <div className="min-w-0 space-y-1"><Label htmlFor="exam-student">Nama santri</Label><SearchableSelect id="exam-student" value={studentId} disabled={!group || busy} placeholder="Pilih santri" searchPlaceholder="Cari nama / NIS" onValueChange={(id) => { if (id !== studentId) switchSelection(() => setStudentId(id)); }} options={(group?.students ?? []).map((s) => ({ value: s.id, label: s.name, description: s.nis ?? undefined }))}/></div>
        <div className="min-w-0 space-y-1"><Label htmlFor="exam-juz">Juz</Label><SearchableSelect id="exam-juz" value={String(juz)} disabled={busy} onValueChange={(v) => changeJuz(Number(v))} options={juzOptions}/></div>
      </div>
    </CardContent></Card>
    {options.isLoading && <p className="text-sm text-muted-foreground">Memuat halaqah...</p>}
    {options.error && <p role="alert">{errorText(options.error, 'Gagal memuat halaqah')} <Button variant="outline" size="sm" onClick={() => void options.refetch()}>Coba lagi</Button></p>}
    {options.data && (!group || !student) && <p className="text-sm text-muted-foreground">{!group ? 'Pilih halaqah terlebih dahulu.' : !group.students.length ? 'Belum ada santri aktif di halaqah ini.' : 'Pilih nama santri untuk melihat nilai ujian.'}</p>}
    {student && query.isLoading && <p className="text-sm text-muted-foreground">Memuat nilai ujian...</p>}
    {student && query.error && !query.data && <p role="alert">{errorText(query.error, 'Gagal memuat nilai ujian')} <Button variant="outline" size="sm" onClick={() => void query.refetch()}>Coba lagi</Button></p>}
    {student && query.data && <ExamEditor key={groupId + ':' + studentId + ':' + juz + ':' + revision} initial={query.data} student={student} groupId={groupId} canManage={canManage} setDirty={setDirty} setBusy={setBusy} changeJuz={changeJuz} reload={reload}/>}
  </div>;
}
