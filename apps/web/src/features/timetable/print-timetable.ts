import {
  currentLetterhead,
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
  type SchoolFallback,
  type SignatureBox,
} from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';
import {
  buildPeriodTimeRows,
  type TimetableClassroomOption,
  type TimetablePlan,
  type TimetableSubjectOption,
  type TimetableTeacherOption,
} from './types';

interface PrintContext {
  school?: SchoolFallback;
  plan: TimetablePlan;
  classrooms: TimetableClassroomOption[];
  teachers: TimetableTeacherOption[];
  subjects: TimetableSubjectOption[];
  curriculumHeadName?: string;
}

function buildScheduleTableHtml(
  ctx: PrintContext,
  filterFn: (lessonId: string) => boolean,
  mode: 'classroom' | 'teacher',
): string {
  const { plan, classrooms, teachers, subjects } = ctx;
  const lessonMap = new Map(plan.lessons.map((l) => [l.id, l]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const classMap = new Map(classrooms.map((c) => [c.id, c]));
  const roomMap = new Map(plan.rooms.map((r) => [r.id, r]));

  const days = plan.daysConfigJson || [];
  const maxPeriods = Math.max(1, ...days.map((d) => d.periods));
  const timeRows = buildPeriodTimeRows(
    maxPeriods,
    plan.startTime,
    plan.periodDuration,
    plan.breakDuration,
    plan.breakAfterPeriods,
  );
  const filteredSlots = plan.slots.filter((s) => filterFn(s.lessonId));

  const headCols = days
    .map((d) => `<th style="text-align:center">${escapeHtml(d.label)}</th>`)
    .join('');

  const bodyRows = timeRows
    .map((row) => {
      if (row.type === 'break') {
        return `<tr><td colspan="${days.length + 1}" style="text-align:center;background:#f8fafc;font-weight:600;font-size:8.5pt">Istirahat (${escapeHtml(row.startTime)}–${escapeHtml(row.endTime)})</td></tr>`;
      }
      const p = row.period!;
      const cells = days
        .map((d) => {
          if (p > d.periods) {
            return `<td style="background:#f8fafc;text-align:center;color:#94a3b8">—</td>`;
          }
          const items = filteredSlots.filter(
            (s) => s.day === d.day && p >= s.startPeriod && p < s.startPeriod + s.length,
          );
          if (items.length === 0) return `<td></td>`;
          const html = items
            .map((s) => {
              const l = lessonMap.get(s.lessonId);
              if (!l) return '';
              const subj = subjectMap.get(l.subjectId);
              const teacher = teacherMap.get(l.teacherId);
              const room = (s.roomId || l.roomId) ? roomMap.get((s.roomId || l.roomId)!) : null;
              const wt =
                l.weekType === 'ODD' ? ' (Ganjil)' : l.weekType === 'EVEN' ? ' (Genap)' : '';
              const subLine =
                mode === 'teacher'
                  ? l.classroomIds.map((id) => classMap.get(id)?.name ?? '').join(', ')
                  : teacher?.name ?? '';
              return `<div style="margin-bottom:2pt">
                <div style="font-weight:700">${escapeHtml(subj?.name || subj?.code || '')}${escapeHtml(wt)}</div>
                <div style="font-size:8pt;color:#475569">${escapeHtml(subLine)}${room ? ` · ${escapeHtml(room.code)}` : ''}</div>
              </div>`;
            })
            .join('');
          return `<td style="vertical-align:top">${html}</td>`;
        })
        .join('');

      return `<tr>
        <td style="white-space:nowrap;font-size:8.5pt;background:#f8fafc">
          <div style="font-weight:700">JP ${p}</div>
          <div style="color:#475569">${escapeHtml(row.startTime)}–${escapeHtml(row.endTime)}</div>
        </td>
        ${cells}
      </tr>`;
    })
    .join('');

  return `<table class="data-table" style="width:100%;margin-top:8pt">
    <thead><tr><th style="width:22mm">Jam</th>${headCols}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>`;
}

function buildSignatures(ctx: PrintContext): string {
  const lh = currentLetterhead(ctx.school);
  const wakaName = ctx.curriculumHeadName?.trim() || ctx.plan.signatureJson?.curriculumHeadName?.trim();
  const boxes: SignatureBox[] = [principalSignature(lh)];
  if (wakaName) {
    boxes.push({
      caption: ['Waka Kurikulum'],
      name: wakaName,
      dated: true,
    });
  }
  return signaturesHtml(lh, boxes);
}

export function printClassTimetable(ctx: PrintContext, classroomId: string): void {
  const lh = currentLetterhead(ctx.school);
  const cls = ctx.classrooms.find((c) => c.id === classroomId);
  const lessonMap = new Map(ctx.plan.lessons.map((l) => [l.id, l]));
  const body = `
    ${docHeaderHtml(lh, `Jadwal Pelajaran — ${cls?.name ?? ''}`, ctx.plan.name)}
    ${buildScheduleTableHtml(
      ctx,
      (lid) => Boolean(lessonMap.get(lid)?.classroomIds.includes(classroomId)),
      'classroom',
    )}
    ${buildSignatures(ctx)}
  `;
  openPrintDocument(`Jadwal Pelajaran ${cls?.name ?? ''}`, body, 'report');
}

export function printTeacherTimetable(ctx: PrintContext, teacherId: string): void {
  const lh = currentLetterhead(ctx.school);
  const teacher = ctx.teachers.find((t) => t.id === teacherId);
  const lessonMap = new Map(ctx.plan.lessons.map((l) => [l.id, l]));
  const body = `
    ${docHeaderHtml(lh, `Jadwal Mengajar — ${teacher?.name ?? ''}`, ctx.plan.name)}
    ${buildScheduleTableHtml(
      ctx,
      (lid) => lessonMap.get(lid)?.teacherId === teacherId,
      'teacher',
    )}
    ${buildSignatures(ctx)}
  `;
  openPrintDocument(`Jadwal Mengajar ${teacher?.name ?? ''}`, body, 'report');
}

export function printAllClassTimetables(ctx: PrintContext): void {
  const lh = currentLetterhead(ctx.school);
  const lessonMap = new Map(ctx.plan.lessons.map((l) => [l.id, l]));
  const pages = ctx.classrooms.map((cls, idx) => {
    const breakStyle = idx < ctx.classrooms.length - 1 ? 'page-break-after:always;' : '';
    return `<div style="${breakStyle}">
      ${docHeaderHtml(lh, `Jadwal Pelajaran — ${cls.name}`, ctx.plan.name)}
      ${buildScheduleTableHtml(
        ctx,
        (lid) => Boolean(lessonMap.get(lid)?.classroomIds.includes(cls.id)),
        'classroom',
      )}
      ${buildSignatures(ctx)}
    </div>`;
  });
  openPrintDocument(`Jadwal Pelajaran Semua Rombel — ${ctx.plan.name}`, pages.join(''), 'report');
}
