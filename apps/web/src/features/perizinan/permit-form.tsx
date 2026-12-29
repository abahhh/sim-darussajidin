import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SearchableSelect } from '@/components/searchable-select';
import { TYPE_LABELS, type PermitInput, type PermitType, type StudentOption } from './types';
import { errorText } from '@/lib/error-text';
export function PermitForm({ students, save, close }: { students?: StudentOption[]; save: (input: PermitInput, studentId: string) => Promise<unknown>; close: () => void }) {
  const [studentId, setStudentId] = useState('');
  const [type, setType] = useState<PermitType>('PULANG');
  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [outside, setOutside] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const offCampus = ['PULANG','KELUAR','KELUARGA'].includes(type) || outside;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    if (students && !studentId) { setError('Pilih santri'); return; }
    if (!start || !end || end <= start) { setError('Waktu kembali harus setelah waktu mulai.'); return; }
    setBusy(true);
    try { await save({ type, reason, ...(destination.trim() ? { destination } : {}), offCampus, startDate: start + ':00+07:00', endDate: end + ':00+07:00' }, studentId); close(); }
    catch (e) { setError(errorText(e, 'Gagal mengajukan izin')); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={v => { if (!v && !busy) close(); }}>
    <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Pengajuan izin santri</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        {students && <div className="space-y-1"><Label>Santri</Label><SearchableSelect value={studentId} onValueChange={setStudentId} options={students.map(s => ({value:s.id,label:s.name + (s.nis ? ' · ' + s.nis : '')}))} placeholder="Pilih santri"/></div>}
        <div className="space-y-1"><Label htmlFor="permit-type">Jenis izin</Label><select id="permit-type" className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm" value={type} onChange={e => setType(e.target.value as PermitType)}>{Object.entries(TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        {['SAKIT','OTHER'].includes(type) && <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={outside} onChange={e => setOutside(e.target.checked)}/> Santri berada di luar pondok</label>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="permit-start">Mulai (WIB)</Label><Input id="permit-start" type="datetime-local" step="60" required value={start} onChange={e => setStart(e.target.value)}/></div>
          <div className="space-y-1"><Label htmlFor="permit-end">Batas kembali (WIB)</Label><Input id="permit-end" type="datetime-local" step="60" required value={end} onChange={e => setEnd(e.target.value)}/></div>
        </div>
        <div className="space-y-1"><Label htmlFor="permit-destination">Tujuan {offCampus ? '' : '(opsional)'}</Label><Input id="permit-destination" required={offCampus} maxLength={300} value={destination} onChange={e => setDestination(e.target.value)}/></div>
        <div className="space-y-1"><Label htmlFor="permit-reason">Alasan izin</Label><textarea id="permit-reason" className="border-input bg-background min-h-24 w-full rounded-md border p-3 text-sm" required maxLength={1000} value={reason} onChange={e => setReason(e.target.value)}/></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={close} disabled={busy}>Batal</Button><Button type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Ajukan izin'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
