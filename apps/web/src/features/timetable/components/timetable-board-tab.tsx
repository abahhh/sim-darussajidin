import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { saveTimetableSlots, setTimetableStatus } from '../api';
import {
  detectConflicts,
  expandLessonCards,
  slotKey,
  solveTimetable,
} from '../solver';
import {
  buildPeriodTimeRows,
  type OptimizationMode,
  type TimetableClassroomOption,
  type TimetablePlan,
  type TimetableSlot,
  type TimetableSubjectOption,
  type TimetableTeacherOption,
} from '../types';

type ViewMode = 'classroom' | 'teacher' | 'room';
type WeekFilter = 'ALL' | 'ODD' | 'EVEN';

export function TimetableBoardTab({
  plan,
  classrooms,
  teachers,
  subjects,
  canManage,
  canPublish,
  onChanged,
}: {
  plan: TimetablePlan;
  classrooms: TimetableClassroomOption[];
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  canManage: boolean;
  canPublish: boolean;
  onChanged: () => void;
}) {
  const [slots, setSlots] = useState<TimetableSlot[]>(plan.slots || []);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('classroom');
  const [weekView, setWeekView] = useState<WeekFilter>('ALL');
  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    classrooms[0]?.id ?? teachers[0]?.id ?? plan.rooms[0]?.id ?? '',
  );
  const [genOpen, setGenOpen] = useState(false);
  const [optMode, setOptMode] = useState<OptimizationMode>('balanced');
  const [preserveLocked, setPreserveLocked] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [dragPayload, setDragPayload] = useState<{
    lessonId: string;
    cardIndex: number;
    length: number;
    roomId: string | null;
  } | null>(null);

  const lessonMap = useMemo(() => new Map(plan.lessons.map((l) => [l.id, l])), [plan.lessons]);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const classMap = useMemo(() => new Map(classrooms.map((c) => [c.id, c])), [classrooms]);
  const roomMap = useMemo(() => new Map(plan.rooms.map((r) => [r.id, r])), [plan.rooms]);

  const entities = useMemo(() => {
    if (viewMode === 'classroom') return classrooms.map((c) => ({ id: c.id, label: c.name }));
    if (viewMode === 'teacher') return teachers.map((t) => ({ id: t.id, label: t.name }));
    return plan.rooms.map((r) => ({ id: r.id, label: `${r.code} — ${r.name}` }));
  }, [viewMode, classrooms, teachers, plan.rooms]);

  const activeEntityId = entities.some((e) => e.id === selectedEntityId)
    ? selectedEntityId
    : entities[0]?.id ?? '';
  const entityIdx = entities.findIndex((e) => e.id === activeEntityId);

  const allCards = useMemo(() => expandLessonCards(plan.lessons), [plan.lessons]);
  const placedSet = useMemo(
    () => new Set(slots.map((s) => slotKey(s.lessonId, s.cardIndex))),
    [slots],
  );
  const unplacedCards = useMemo(
    () => allCards.filter((c) => !placedSet.has(slotKey(c.lessonId, c.cardIndex))),
    [allCards, placedSet],
  );

  const conflicts = useMemo(() => detectConflicts(plan, slots), [plan, slots]);
  const conflictSlotKeys = useMemo(
    () => new Set(conflicts.hard.map((c) => c.slotKey)),
    [conflicts.hard],
  );

  const days = plan.daysConfigJson || [];
  const maxPeriods = Math.max(1, ...days.map((d) => d.periods));
  const timeRows = useMemo(
    () =>
      buildPeriodTimeRows(
        maxPeriods,
        plan.startTime,
        plan.periodDuration,
        plan.breakDuration,
        plan.breakAfterPeriods,
      ),
    [maxPeriods, plan.startTime, plan.periodDuration, plan.breakDuration, plan.breakAfterPeriods],
  );

  const schoolBlockSet = useMemo(
    () => new Set((plan.schoolBlocksJson || []).map((b) => `${b.day}:${b.period}`)),
    [plan.schoolBlocksJson],
  );

  const visibleSlots = useMemo(() => {
    return slots.filter((s) => {
      const l = lessonMap.get(s.lessonId);
      if (!l) return false;
      const wt = l.weekType ?? 'ALL';
      if (weekView === 'ODD' && wt === 'EVEN') return false;
      if (weekView === 'EVEN' && wt === 'ODD') return false;
      if (viewMode === 'classroom') return l.classroomIds.includes(activeEntityId);
      if (viewMode === 'teacher') return l.teacherId === activeEntityId;
      return (s.roomId || l.roomId) === activeEntityId;
    });
  }, [slots, lessonMap, weekView, viewMode, activeEntityId]);

  const handleRunGenerate = () => {
    const res = solveTimetable(plan, {
      mode: optMode,
      preserveLocked,
      existingSlots: slots,
    });
    setSlots(res.slots);
    setDirty(true);
    setGenOpen(false);
    setToast(
      `Selesai (${res.elapsedMs} ms) · ${res.placedCount}/${res.totalCards} sesi terjadwal · ${res.hardConflicts} konflik.`,
    );
  };

  const handleDropOnCell = (day: number, period: number) => {
    if (!canManage || !dragPayload) return;
    const key = slotKey(dragPayload.lessonId, dragPayload.cardIndex);
    setSlots((prev) => {
      const without = prev.filter((s) => slotKey(s.lessonId, s.cardIndex) !== key);
      return [
        ...without,
        {
          lessonId: dragPayload.lessonId,
          cardIndex: dragPayload.cardIndex,
          day,
          startPeriod: period,
          length: dragPayload.length,
          roomId: dragPayload.roomId,
          locked: false,
        },
      ];
    });
    setDirty(true);
    setDragPayload(null);
  };

  const toggleLock = (key: string) => {
    if (!canManage) return;
    setSlots((prev) =>
      prev.map((s) =>
        slotKey(s.lessonId, s.cardIndex) === key ? { ...s, locked: !s.locked } : s,
      ),
    );
    setDirty(true);
  };

  const unplaceSlot = (key: string) => {
    if (!canManage) return;
    setSlots((prev) => prev.filter((s) => slotKey(s.lessonId, s.cardIndex) !== key));
    setDirty(true);
  };

  const handleClearUnlocked = () => {
    setSlots((prev) => prev.filter((s) => s.locked));
    setDirty(true);
  };

  const handleSaveSlots = async () => {
    setSaving(true);
    try {
      await saveTimetableSlots(plan.id, slots);
      setDirty(false);
      setToast('Jadwal disimpan.');
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToggle = async () => {
    setPublishing(true);
    try {
      if (dirty) {
        await saveTimetableSlots(plan.id, slots);
        setDirty(false);
      }
      const nextStatus = plan.status === 'PUBLISHED' ? 'ARCHIVED' : 'PUBLISHED';
      await setTimetableStatus(plan.id, nextStatus);
      setToast(nextStatus === 'PUBLISHED' ? 'Jadwal diterbitkan ke portal.' : 'Jadwal diarsipkan.');
      onChanged();
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {toast && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-60 hover:opacity-100">
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Single-row Clean Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            {(
              [
                { id: 'classroom', label: 'Rombel' },
                { id: 'teacher', label: 'Guru' },
                { id: 'room', label: 'Ruang' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setViewMode(v.id);
                  setSelectedEntityId('');
                }}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  viewMode === v.id
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-1.5"
              disabled={entityIdx <= 0}
              onClick={() => setSelectedEntityId(entities[entityIdx - 1]?.id ?? '')}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <select
              value={activeEntityId}
              onChange={(e) => setSelectedEntityId(e.target.value)}
              className="h-8 min-w-[150px] rounded-md border border-input bg-background px-2 text-xs font-medium"
            >
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-1.5"
              disabled={entityIdx < 0 || entityIdx >= entities.length - 1}
              onClick={() => setSelectedEntityId(entities[entityIdx + 1]?.id ?? '')}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <select
            value={weekView}
            onChange={(e) => setWeekView(e.target.value as WeekFilter)}
            aria-label="Filter minggu"
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="ALL">Semua Minggu</option>
            <option value="ODD">Minggu Ganjil</option>
            <option value="EVEN">Minggu Genap</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {conflicts.hard.length > 0 ? (
            <Badge variant="destructive" className="h-7 gap-1 text-xs">
              <AlertTriangle className="size-3" />
              {conflicts.hard.length} Konflik
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-7 gap-1 border-emerald-200 bg-emerald-50 text-xs text-emerald-700"
            >
              <CheckCircle2 className="size-3" />
              {slots.length}/{allCards.length}
            </Badge>
          )}

          {canManage && (
            <>
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => setGenOpen(true)}
                disabled={allCards.length === 0}
              >
                <Sparkles className="mr-1.5 size-3.5" />
                Susun Otomatis
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => void handleSaveSlots()}
                disabled={saving || !dirty}
              >
                <Save className="mr-1.5 size-3.5" />
                {saving ? 'Menyimpan...' : dirty ? 'Simpan *' : 'Tersimpan'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-2"
                onClick={handleClearUnlocked}
                disabled={slots.length === 0}
                title="Kosongkan sesi tidak terkunci"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </>
          )}
          {canPublish && (
            <Button
              size="sm"
              variant={plan.status === 'PUBLISHED' ? 'outline' : 'secondary'}
              className="h-8 text-xs"
              disabled={publishing || slots.length === 0}
              onClick={() => void handlePublishToggle()}
            >
              {plan.status === 'PUBLISHED' ? 'Arsipkan' : 'Terbitkan'}
            </Button>
          )}
        </div>
      </div>

      {/* Main Split: Grid + Optional Unplaced Sidebar */}
      <div
        className={
          unplacedCards.length > 0
            ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_240px] xl:items-start'
            : ''
        }
      >
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[680px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="w-24 border-r border-border px-2.5 py-2 text-left font-semibold">
                  Jam
                </th>
                {days.map((d) => (
                  <th
                    key={d.day}
                    className="border-r border-border px-2 py-2 text-center font-semibold last:border-r-0"
                  >
                    <div>{d.label}</div>
                    {d.periodDuration && d.periodDuration !== plan.periodDuration && (
                      <div className="text-[10px] font-normal text-muted-foreground">
                        {d.periodDuration}m
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeRows.map((row, rowIdx) => {
                if (row.type === 'break') {
                  return (
                    <tr key={`brk-${rowIdx}`} className="border-b border-border bg-muted/25">
                      <td
                        colSpan={days.length + 1}
                        className="px-3 py-1 text-center text-[11px] font-medium text-muted-foreground"
                      >
                        Istirahat · {row.startTime}–{row.endTime}
                      </td>
                    </tr>
                  );
                }
                const p = row.period!;
                return (
                  <tr key={`p-${p}`} className="border-b border-border last:border-b-0">
                    <td className="border-r border-border bg-muted/15 px-2.5 py-2 align-top">
                      <div className="font-semibold">JP {p}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {row.startTime}
                      </div>
                    </td>
                    {days.map((d) => {
                      const outOfRange = p > d.periods;
                      const blocked = schoolBlockSet.has(`${d.day}:${p}`);
                      const cellSlots = visibleSlots.filter(
                        (s) => s.day === d.day && p >= s.startPeriod && p < s.startPeriod + s.length,
                      );
                      const startingSlots = cellSlots.filter((s) => s.startPeriod === p);
                      const continuingSlots = cellSlots.filter((s) => s.startPeriod < p);

                      return (
                        <td
                          key={d.day}
                          onDragOver={(e) => {
                            if (!outOfRange && !blocked && canManage) e.preventDefault();
                          }}
                          onDrop={() => {
                            if (!outOfRange && !blocked) handleDropOnCell(d.day, p);
                          }}
                          className={`min-h-[52px] border-r border-border p-1 align-top last:border-r-0 ${
                            outOfRange
                              ? 'bg-muted/35'
                              : blocked
                                ? 'bg-destructive/5'
                                : 'hover:bg-muted/20'
                          }`}
                        >
                          {outOfRange ? null : blocked ? (
                            <div className="rounded bg-destructive/10 px-1.5 py-1 text-center text-[10px] text-destructive">
                              Non-Pelajaran
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1">
                              {startingSlots.map((s) => {
                                const l = lessonMap.get(s.lessonId);
                                if (!l) return null;
                                const key = slotKey(s.lessonId, s.cardIndex);
                                const subj = subjectMap.get(l.subjectId);
                                const teacher = teacherMap.get(l.teacherId);
                                const room = (s.roomId || l.roomId)
                                  ? roomMap.get((s.roomId || l.roomId)!)
                                  : null;
                                const color = plan.subjectColorsJson?.[l.subjectId] || '#059669';
                                const hasConflict = conflictSlotKeys.has(key);
                                const wt = l.weekType ?? 'ALL';

                                return (
                                  <div
                                    key={key}
                                    draggable={canManage}
                                    onDragStart={() =>
                                      setDragPayload({
                                        lessonId: s.lessonId,
                                        cardIndex: s.cardIndex,
                                        length: s.length,
                                        roomId: s.roomId,
                                      })
                                    }
                                    className={`group relative rounded-lg border p-1.5 text-[11px] transition-shadow ${
                                      hasConflict
                                        ? 'border-destructive bg-destructive/10'
                                        : 'border-border bg-background hover:shadow-xs'
                                    } ${canManage ? 'cursor-grab active:cursor-grabbing' : ''}`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="flex min-w-0 items-center gap-1.5">
                                        <span
                                          className="size-2 shrink-0 rounded-full"
                                          style={{ backgroundColor: color }}
                                        />
                                        <span className="truncate font-semibold text-foreground">
                                          {subj?.code || subj?.name}
                                        </span>
                                      </div>
                                      <div className="flex shrink-0 items-center gap-0.5">
                                        {wt !== 'ALL' && (
                                          <span
                                            className={`rounded px-1 text-[9px] font-semibold ${
                                              wt === 'ODD'
                                                ? 'bg-amber-100 text-amber-900'
                                                : 'bg-sky-100 text-sky-900'
                                            }`}
                                          >
                                            {wt === 'ODD' ? 'Gjl' : 'Gnp'}
                                          </span>
                                        )}
                                        {canManage && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => toggleLock(key)}
                                              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                                            >
                                              {s.locked ? (
                                                <Lock className="size-3 text-amber-600" />
                                              ) : (
                                                <Unlock className="size-3 opacity-35 group-hover:opacity-100" />
                                              )}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => unplaceSlot(key)}
                                              className="rounded p-0.5 text-muted-foreground opacity-35 hover:text-destructive group-hover:opacity-100"
                                            >
                                              <X className="size-3" />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                                      {viewMode === 'teacher'
                                        ? l.classroomIds
                                            .map((cid) => classMap.get(cid)?.name)
                                            .join(', ')
                                        : teacher?.name}
                                    </div>
                                    {(s.length > 1 || room) && (
                                      <div className="mt-0.5 flex items-center justify-between text-[10px] text-muted-foreground">
                                        <span>{s.length} JP</span>
                                        {room && <span className="font-mono">{room.code}</span>}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {continuingSlots.length > 0 && startingSlots.length === 0 && (
                                <div className="rounded border border-dashed border-border/60 py-1 text-center text-[10px] text-muted-foreground/70">
                                  ↓
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Compact Unplaced Sidebar */}
        {unplacedCards.length > 0 && (
          <aside className="rounded-xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span>Belum Dijadwalkan</span>
              <Badge variant="secondary" className="text-[11px]">
                {unplacedCards.length}
              </Badge>
            </div>
            <div className="flex max-h-[520px] flex-col gap-1.5 overflow-y-auto">
              {unplacedCards.slice(0, 40).map((c) => {
                const subj = subjectMap.get(c.lesson.subjectId);
                const teacher = teacherMap.get(c.lesson.teacherId);
                const clsNames = c.lesson.classroomIds
                  .map((id) => classMap.get(id)?.name)
                  .join('+');
                const k = slotKey(c.lessonId, c.cardIndex);
                return (
                  <div
                    key={k}
                    draggable={canManage}
                    onDragStart={() =>
                      setDragPayload({
                        lessonId: c.lessonId,
                        cardIndex: c.cardIndex,
                        length: c.lesson.length,
                        roomId: c.lesson.roomId,
                      })
                    }
                    className="cursor-grab rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 text-[11px] hover:border-primary"
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span className="truncate">{subj?.code || subj?.name}</span>
                      <span className="text-[10px] text-muted-foreground">{c.lesson.length} JP</span>
                    </div>
                    <div className="truncate text-[10px] text-muted-foreground">
                      {clsNames} · {teacher?.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Auto-Schedule Dialog */}
      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Susun Jadwal Otomatis</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              {(
                [
                  { id: 'fast', label: 'Ringkas (15 iterasi)' },
                  { id: 'balanced', label: 'Standar (40 iterasi)' },
                  { id: 'max', label: 'Mendalam (90 iterasi)' },
                ] as const
              ).map((m) => (
                <label
                  key={m.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <input
                    type="radio"
                    name="opt-mode"
                    checked={optMode === m.id}
                    onChange={() => setOptMode(m.id)}
                    className="accent-primary"
                  />
                  {m.label}
                </label>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={preserveLocked}
                onChange={(e) => setPreserveLocked(e.target.checked)}
                className="accent-primary"
              />
              Pertahankan sesi terkunci
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleRunGenerate}>
              <Sparkles className="mr-1.5 size-4" />
              Jalankan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
