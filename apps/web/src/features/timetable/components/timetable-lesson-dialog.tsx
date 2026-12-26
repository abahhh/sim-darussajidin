import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
  TimetableClassroomOption,
  TimetablePlan,
  TimetableSubjectOption,
  TimetableTeacherOption,
  TimetableWeekType,
} from '../types';

export interface LessonFormState {
  id: string | null;
  teacherId: string;
  subjectId: string;
  classroomIds: string[];
  count: number;
  length: number;
  roomId: string;
  movingGroup: string;
  weekType: TimetableWeekType;
  fixedDay: string;
  fixedPeriod: string;
}

const WEEK_LABELS: Record<TimetableWeekType, string> = {
  ALL: 'Setiap Minggu',
  ODD: 'Minggu Ganjil',
  EVEN: 'Minggu Genap',
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: LessonFormState;
  setForm: Dispatch<SetStateAction<LessonFormState>>;
  formError: string | null;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
  plan: TimetablePlan;
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  classrooms: TimetableClassroomOption[];
  toggleClass: (id: string) => void;
}

export function TimetableLessonDialog({
  open,
  onOpenChange,
  form,
  setForm,
  formError,
  saving,
  onSubmit,
  plan,
  teachers,
  subjects,
  classrooms,
  toggleClass,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{form.id ? 'Ubah Alokasi' : 'Tambah Alokasi'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-3.5">
          {formError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="l-teacher" className="text-xs">
                Guru *
              </Label>
              <select
                id="l-teacher"
                value={form.teacherId}
                onChange={(e) => setForm((p) => ({ ...p, teacherId: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                required
              >
                <option value="">Pilih guru</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="l-subject" className="text-xs">
                Mata Pelajaran *
              </Label>
              <select
                id="l-subject"
                value={form.subjectId}
                onChange={(e) => setForm((p) => ({ ...p, subjectId: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                required
              >
                <option value="">Pilih mapel</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Rombel * (&gt;1 = Kelas Gabungan)</Label>
            <div className="grid max-h-32 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-border p-2 sm:grid-cols-3">
              {classrooms.map((c) => {
                const checked = form.classroomIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-xs ${
                      checked ? 'border-primary bg-primary/10 font-medium text-primary' : 'border-border'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleClass(c.id)}
                      className="accent-primary"
                    />
                    <span className="truncate">{c.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="l-count" className="text-xs">
                Pertemuan / Pekan
              </Label>
              <Input
                id="l-count"
                type="number"
                min={1}
                max={10}
                value={form.count}
                onChange={(e) => setForm((p) => ({ ...p, count: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="l-len" className="text-xs">
                JP / Pertemuan
              </Label>
              <Input
                id="l-len"
                type="number"
                min={1}
                max={6}
                value={form.length}
                onChange={(e) => setForm((p) => ({ ...p, length: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="l-week" className="text-xs">
                Siklus Minggu
              </Label>
              <select
                id="l-week"
                value={form.weekType}
                onChange={(e) =>
                  setForm((p) => ({ ...p, weekType: e.target.value as TimetableWeekType }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {(Object.keys(WEEK_LABELS) as TimetableWeekType[]).map((k) => (
                  <option key={k} value={k}>
                    {WEEK_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="l-room" className="text-xs">
                Ruang Khusus
              </Label>
              <select
                id="l-room"
                value={form.roomId}
                onChange={(e) => setForm((p) => ({ ...p, roomId: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="">Default</option>
                {plan.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="l-moving" className="text-xs">
                Sesi Paralel / Peminatan
              </Label>
              <Input
                id="l-moving"
                value={form.movingGroup}
                onChange={(e) => setForm((p) => ({ ...p, movingGroup: e.target.value }))}
                placeholder="Opsional (misal: Peminatan XI)"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="l-fday" className="text-xs">
                Slot Tetap — Hari
              </Label>
              <select
                id="l-fday"
                value={form.fixedDay}
                onChange={(e) => setForm((p) => ({ ...p, fixedDay: e.target.value }))}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Otomatis</option>
                {plan.daysConfigJson.map((d) => (
                  <option key={d.day} value={d.day}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="l-fper" className="text-xs">
                Slot Tetap — Mulai JP
              </Label>
              <Input
                id="l-fper"
                type="number"
                min={1}
                max={16}
                value={form.fixedPeriod}
                onChange={(e) => setForm((p) => ({ ...p, fixedPeriod: e.target.value }))}
                placeholder="Opsional"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
