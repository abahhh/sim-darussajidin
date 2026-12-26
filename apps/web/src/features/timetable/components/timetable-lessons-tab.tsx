import { Layers, Pencil, Plus, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createTimetableLesson,
  deleteTimetableLesson,
  syncTimetableLessons,
  updateTimetableLesson,
} from '../api';
import type {
  TimetableClassroomOption,
  TimetableLesson,
  TimetablePlan,
  TimetableSubjectOption,
  TimetableTeacherOption,
  TimetableWeekType,
} from '../types';

const WEEK_LABELS: Record<TimetableWeekType, string> = {
  ALL: 'Semua Minggu',
  ODD: 'Minggu Ganjil',
  EVEN: 'Minggu Genap',
};

interface LessonForm {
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

const EMPTY_FORM: LessonForm = {
  id: null,
  teacherId: '',
  subjectId: '',
  classroomIds: [],
  count: 2,
  length: 2,
  roomId: '',
  movingGroup: '',
  weekType: 'ALL',
  fixedDay: '',
  fixedPeriod: '',
};

export function TimetableLessonsTab({
  plan,
  classrooms,
  teachers,
  subjects,
  canManage,
  onChanged,
}: {
  plan: TimetablePlan;
  classrooms: TimetableClassroomOption[];
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const [search, setSearch] = useState('');
  const [weekFilter, setWeekFilter] = useState<'ALL_FILTER' | TimetableWeekType>('ALL_FILTER');
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<LessonForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const classMap = useMemo(() => new Map(classrooms.map((c) => [c.id, c])), [classrooms]);
  const roomMap = useMemo(() => new Map(plan.rooms.map((r) => [r.id, r])), [plan.rooms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plan.lessons.filter((l) => {
      const wt = l.weekType ?? 'ALL';
      if (weekFilter !== 'ALL_FILTER' && wt !== weekFilter) return false;
      if (!q) return true;
      const tName = teacherMap.get(l.teacherId)?.name.toLowerCase() ?? '';
      const sName = subjectMap.get(l.subjectId)?.name.toLowerCase() ?? '';
      const cNames = l.classroomIds
        .map((id) => classMap.get(id)?.name.toLowerCase() ?? '')
        .join(' ');
      const mg = (l.movingGroup ?? '').toLowerCase();
      return tName.includes(q) || sName.includes(q) || cNames.includes(q) || mg.includes(q);
    });
  }, [plan.lessons, search, weekFilter, teacherMap, subjectMap, classMap]);

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      teacherId: teachers[0]?.id ?? '',
      subjectId: subjects[0]?.id ?? '',
      classroomIds: classrooms[0] ? [classrooms[0].id] : [],
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (l: TimetableLesson) => {
    setForm({
      id: l.id,
      teacherId: l.teacherId,
      subjectId: l.subjectId,
      classroomIds: [...l.classroomIds],
      count: l.count,
      length: l.length,
      roomId: l.roomId || '',
      movingGroup: l.movingGroup || '',
      weekType: l.weekType ?? 'ALL',
      fixedDay: l.fixedDay !== null ? String(l.fixedDay) : '',
      fixedPeriod: l.fixedPeriod !== null ? String(l.fixedPeriod) : '',
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const toggleClass = (cid: string) => {
    setForm((prev) => ({
      ...prev,
      classroomIds: prev.classroomIds.includes(cid)
        ? prev.classroomIds.filter((id) => id !== cid)
        : [...prev.classroomIds, cid],
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.teacherId || !form.subjectId || form.classroomIds.length === 0) {
      setFormError('Pilih guru, mapel, dan minimal 1 rombel.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        teacherId: form.teacherId,
        subjectId: form.subjectId,
        classroomIds: form.classroomIds,
        count: Number(form.count) || 1,
        length: Number(form.length) || 2,
        roomId: form.roomId || null,
        movingGroup: form.movingGroup.trim() || null,
        weekType: form.weekType,
        fixedDay: form.fixedDay !== '' ? Number(form.fixedDay) : null,
        fixedPeriod: form.fixedPeriod !== '' ? Number(form.fixedPeriod) : null,
      };
      if (form.id) {
        await updateTimetableLesson(form.id, payload);
      } else {
        await createTimetableLesson(plan.id, payload);
      }
      setDialogOpen(false);
      onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await syncTimetableLessons(plan.id, { defaultCount: 2, defaultLength: 2 });
      setSyncMsg(
        res.created > 0
          ? `${res.created} alokasi mapel ditarik dari Akademik.`
          : 'Data sudah sinkron.',
      );
      onChanged();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {syncMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
          {syncMsg}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Alokasi Mapel &amp; Guru</CardTitle>
          {canManage && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleSync()}
                disabled={syncing}
              >
                <RefreshCw className={`mr-1.5 size-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Tarik dari Akademik
              </Button>
              <Button size="sm" onClick={openCreate}>
                <Plus className="mr-1.5 size-3.5" />
                Tambah Alokasi
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL_FILTER', label: `Semua (${plan.lessons.length})` },
                  { id: 'ALL', label: 'Tetap' },
                  { id: 'ODD', label: 'Ganjil' },
                  { id: 'EVEN', label: 'Genap' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWeekFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    weekFilter === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari guru, mapel, rombel..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
              Belum ada data alokasi mapel.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Guru</th>
                    <th className="py-2 pr-3 font-medium">Mapel</th>
                    <th className="py-2 pr-3 font-medium">Rombel</th>
                    <th className="py-2 pr-3 font-medium">Beban</th>
                    <th className="py-2 pr-3 font-medium">Keterangan</th>
                    <th className="py-2 pr-3 font-medium">Ruang</th>
                    {canManage && <th className="py-2 text-right font-medium">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((l) => {
                    const teacher = teacherMap.get(l.teacherId);
                    const subject = subjectMap.get(l.subjectId);
                    const room = l.roomId ? roomMap.get(l.roomId) : null;
                    const wt = l.weekType ?? 'ALL';
                    return (
                      <tr key={l.id} className="hover:bg-muted/30">
                        <td className="py-2 pr-3 font-medium">{teacher?.name ?? '—'}</td>
                        <td className="py-2 pr-3">
                          <span className="font-mono text-xs text-muted-foreground">
                            {subject?.code}
                          </span>{' '}
                          {subject?.name ?? '—'}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex flex-wrap gap-1">
                            {l.classroomIds.map((cid) => (
                              <Badge key={cid} variant="outline" className="text-xs">
                                {classMap.get(cid)?.name ?? '?'}
                              </Badge>
                            ))}
                            {l.classroomIds.length > 1 && (
                              <Badge variant="secondary" className="text-[10px]">
                                <Users className="mr-1 size-3" />
                                Gabungan
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2 pr-3 font-mono text-xs">
                          {l.count}×{l.length} ({l.count * l.length} JP)
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {wt === 'ODD' && (
                              <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 text-[10px]">
                                Ganjil
                              </Badge>
                            )}
                            {wt === 'EVEN' && (
                              <Badge className="bg-sky-100 text-sky-900 hover:bg-sky-100 text-[10px]">
                                Genap
                              </Badge>
                            )}
                            {l.movingGroup && (
                              <Badge variant="outline" className="text-[10px]">
                                <Layers className="mr-1 size-3" />
                                {l.movingGroup}
                              </Badge>
                            )}
                            {l.fixedDay !== null && l.fixedPeriod !== null && (
                              <Badge variant="secondary" className="text-[10px]">
                                Tetap JP {l.fixedPeriod}
                              </Badge>
                            )}
                            {wt === 'ALL' && !l.movingGroup && l.fixedDay === null && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 pr-3 text-xs text-muted-foreground">
                          {room ? room.code : '—'}
                        </td>
                        {canManage && (
                          <td className="py-2 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2"
                                onClick={() => openEdit(l)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-destructive"
                                onClick={() => void deleteTimetableLesson(l.id).then(onChanged)}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Ubah Alokasi' : 'Tambah Alokasi'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-3.5">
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
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
