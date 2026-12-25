import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { SearchableSelect } from '@/components/searchable-select';
import { errorText } from '@/lib/error-text';
import { useTahfizhMutations } from '../hooks';
import { KIND_LABELS, GRADE_LABELS, type RecordInput, type StudentOption } from '../types';

const schema = z.object({
  studentId: z.string().min(1, 'Pilih santri'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal wajib diisi'),
  kind: z.enum(['TAHSIN', 'ZIYADAH', 'MUROJAAH_BAID', 'MUROJAAH_QARIB']),
  grade: z.enum(['JAYYID', 'MUMTAZ']),
  volume: z.string(), pageFrom: z.string(), pageTo: z.string(), blockFrom: z.string(), blockTo: z.string(),
  surah: z.string(), ayahFrom: z.string(), ayahTo: z.string(), note: z.string().max(1000),
}).superRefine((v, ctx) => {
  const range = (a: string, b: string, max: number) => /^\d+$/.test(a) && /^\d+$/.test(b) && +a >= 1 && +b >= +a && +b <= max;
  const err = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (v.kind === 'MUROJAAH_QARIB') {
    if (!v.surah.trim()) err('surah', 'Nama surah wajib diisi');
    if (!range(v.ayahFrom, v.ayahTo, 286)) err('ayahFrom', 'Rentang ayat tidak valid');
  } else {
    if (!range(v.pageFrom, v.pageTo, 1000)) err('pageFrom', 'Rentang halaman tidak valid');
    if (v.kind === 'TAHSIN' && !v.volume.trim()) err('volume', 'Jilid wajib diisi');
    if (v.kind === 'ZIYADAH' && (![1,2,3,4].includes(+v.blockFrom) || ![1,2,3,4].includes(+v.blockTo) ||
          (+v.pageFrom === +v.pageTo && +v.blockTo < +v.blockFrom))) err('blockFrom', 'Rentang blok tidak valid');
  }
});
type Form = z.infer<typeof schema>;
const nativeSelect = 'h-10 w-full rounded-md border bg-background px-3 text-sm';

export function RecordDialog({ today, students, close }: { today: string; students: StudentOption[]; close: () => void }) {
  const { register, control, setValue, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { date: today, studentId: '', kind: 'ZIYADAH', grade: 'MUMTAZ', volume: '', pageFrom: '', pageTo: '', blockFrom: '1', blockTo: '4', surah: '', ayahFrom: '', ayahTo: '', note: '' },
  });
  const { create } = useTahfizhMutations();
  const kind = useWatch({ control, name: 'kind' });
  const student = useWatch({ control, name: 'studentId' });
  const submit = async (v: Form) => {
    const data: RecordInput = { studentId: v.studentId, date: v.date, kind: v.kind, grade: v.grade, note: v.note };
    if (v.kind === 'MUROJAAH_QARIB') Object.assign(data, { surah: v.surah.trim(), ayahFrom: +v.ayahFrom, ayahTo: +v.ayahTo });
    else {
      Object.assign(data, { pageFrom: +v.pageFrom, pageTo: +v.pageTo });
      if (v.kind === 'TAHSIN') data.volume = v.volume.trim();
      if (v.kind === 'ZIYADAH') Object.assign(data, { blockFrom: +v.blockFrom, blockTo: +v.blockTo });
    }
    try { await create.mutateAsync(data); toast.success('Setoran berhasil disimpan'); close(); }
    catch (e) { toast.error(errorText(e, 'Gagal menyimpan setoran')); }
  };
  const message = Object.values(errors).find((e) => e.message)?.message;
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !create.isPending) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Input setoran Tahfizh</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(submit)}>
          <div className="space-y-1"><Label htmlFor="record-student">Santri</Label>
            <SearchableSelect id="record-student" value={student} onValueChange={(v) => setValue('studentId', v, { shouldValidate: true })} options={students.map((s) => ({ value: s.id, label: s.name + ' · ' + s.nis }))} placeholder="Pilih santri"/>
          </div>
          <div className="space-y-1"><Label htmlFor="record-date">Tanggal</Label><Input id="record-date" type="date" max={today} {...register('date')}/></div>
          <div className="space-y-1"><Label htmlFor="record-kind">Jenis setoran</Label>
            <select id="record-kind" className={nativeSelect} {...register('kind')}>{Object.entries(KIND_LABELS).map(([v,label]) => <option key={v} value={v}>{label}</option>)}</select>
          </div>
          {kind === 'TAHSIN' && <div className="space-y-1"><Label htmlFor="record-volume">Jilid Ummi</Label><Input id="record-volume" placeholder="Contoh: Jilid 3" {...register('volume')}/></div>}
          {kind === 'MUROJAAH_QARIB' ? <>
            <div className="space-y-1"><Label htmlFor="record-surah">Surah</Label><Input id="record-surah" placeholder="Contoh: Al-Baqarah" {...register('surah')}/></div>
            <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="ayah-from">Ayat awal</Label><Input id="ayah-from" type="number" min={1} max={286} {...register('ayahFrom')}/></div><div><Label htmlFor="ayah-to">Ayat akhir</Label><Input id="ayah-to" type="number" min={1} max={286} {...register('ayahTo')}/></div></div>
          </> : <>
            <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="page-from">Halaman awal</Label><Input id="page-from" type="number" min={1} {...register('pageFrom')}/></div><div><Label htmlFor="page-to">Halaman akhir</Label><Input id="page-to" type="number" min={1} {...register('pageTo')}/></div></div>
            {kind === 'ZIYADAH' && <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="block-from">Blok awal</Label><select id="block-from" className={nativeSelect} {...register('blockFrom')}>{[1,2,3,4].map((v) => <option key={v}>{v}</option>)}</select></div><div><Label htmlFor="block-to">Blok akhir</Label><select id="block-to" className={nativeSelect} {...register('blockTo')}>{[1,2,3,4].map((v) => <option key={v}>{v}</option>)}</select></div></div>}
          </>}
          <div className="space-y-1"><Label htmlFor="record-grade">Penilaian</Label><select id="record-grade" className={nativeSelect} {...register('grade')}>{Object.entries(GRADE_LABELS).map(([v,label]) => <option key={v} value={v}>{label}</option>)}</select></div>
          <div className="space-y-1"><Label htmlFor="record-note">Catatan musyrif</Label><Textarea id="record-note" {...register('note')}/></div>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <DialogFooter><Button type="button" variant="outline" onClick={close} disabled={create.isPending}>Batal</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? 'Menyimpan...' : 'Simpan setoran'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
