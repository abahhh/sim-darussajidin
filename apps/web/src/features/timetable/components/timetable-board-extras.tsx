import { Lock, Sparkles, Unlock, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { slotKey, type TimetableCard } from '../solver';
import type {
  OptimizationMode,
  TimetableClassroomOption,
  TimetableLesson,
  TimetableRoom,
  TimetableSlot,
  TimetableSubjectOption,
  TimetableTeacherOption,
} from '../types';

export interface DragSlotPayload {
  lessonId: string;
  cardIndex: number;
  length: number;
  roomId: string | null;
}

export function TimetableSlotCard({
  slot,
  lesson,
  slotKeyValue,
  subject,
  teacher,
  room,
  color,
  hasConflict,
  canManage,
  viewMode,
  classMap,
  onDragStart,
  onToggleLock,
  onUnplace,
}: {
  slot: TimetableSlot;
  lesson: TimetableLesson;
  slotKeyValue: string;
  subject?: TimetableSubjectOption;
  teacher?: TimetableTeacherOption;
  room?: TimetableRoom | null;
  color: string;
  hasConflict: boolean;
  canManage: boolean;
  viewMode: 'classroom' | 'teacher' | 'room';
  classMap: Map<string, TimetableClassroomOption>;
  onDragStart: (payload: DragSlotPayload) => void;
  onToggleLock: (key: string) => void;
  onUnplace: (key: string) => void;
}) {
  const wt = lesson.weekType ?? 'ALL';
  return (
    <div
      draggable={canManage}
      onDragStart={() =>
        onDragStart({
          lessonId: slot.lessonId,
          cardIndex: slot.cardIndex,
          length: slot.length,
          roomId: slot.roomId,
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
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span className="truncate font-semibold text-foreground">
            {subject?.code || subject?.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {wt !== 'ALL' && (
            <span
              className={`rounded px-1 text-[9px] font-semibold ${
                wt === 'ODD' ? 'bg-amber-100 text-amber-900' : 'bg-sky-100 text-sky-900'
              }`}
            >
              {wt === 'ODD' ? 'Gjl' : 'Gnp'}
            </span>
          )}
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => onToggleLock(slotKeyValue)}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                {slot.locked ? (
                  <Lock className="size-3 text-amber-600" />
                ) : (
                  <Unlock className="size-3 opacity-35 group-hover:opacity-100" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onUnplace(slotKeyValue)}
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
          ? lesson.classroomIds.map((cid) => classMap.get(cid)?.name).join(', ')
          : teacher?.name}
      </div>
      {(slot.length > 1 || room) && (
        <div className="mt-0.5 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{slot.length} JP</span>
          {room && <span className="font-mono">{room.code}</span>}
        </div>
      )}
    </div>
  );
}

export function UnplacedCardsSidebar({
  unplacedCards,
  canManage,
  subjectMap,
  teacherMap,
  classMap,
  onDragStart,
}: {
  unplacedCards: TimetableCard[];
  canManage: boolean;
  subjectMap: Map<string, TimetableSubjectOption>;
  teacherMap: Map<string, TimetableTeacherOption>;
  classMap: Map<string, TimetableClassroomOption>;
  onDragStart: (payload: DragSlotPayload) => void;
}) {
  if (unplacedCards.length === 0) return null;

  return (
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
                onDragStart({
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
  );
}

export function AutoScheduleDialog({
  open,
  onOpenChange,
  optMode,
  setOptMode,
  preserveLocked,
  setPreserveLocked,
  onRunGenerate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  optMode: OptimizationMode;
  setOptMode: (mode: OptimizationMode) => void;
  preserveLocked: boolean;
  setPreserveLocked: (val: boolean) => void;
  onRunGenerate: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={onRunGenerate}>
            <Sparkles className="mr-1.5 size-4" />
            Jalankan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
