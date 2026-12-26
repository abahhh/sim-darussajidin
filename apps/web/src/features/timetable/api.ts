import { api } from '@/lib/api';
import type {
  TimetableCampus,
  TimetableLesson,
  TimetablePlan,
  TimetableRoom,
  TimetableSlot,
  TimetableStatus,
  TimetableWorkspace,
} from './types';

export function fetchTimetableWorkspace(params?: {
  academicYearId?: string;
  termId?: string;
}): Promise<TimetableWorkspace> {
  const qs = new URLSearchParams();
  if (params?.academicYearId) qs.set('academicYearId', params.academicYearId);
  if (params?.termId) qs.set('termId', params.termId);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return api.get<TimetableWorkspace>(`/timetable/workspace${suffix}`);
}

export function updateTimetablePlan(
  planId: string,
  payload: Partial<
    Pick<
      TimetablePlan,
      | 'name'
      | 'dayPattern'
      | 'daysConfigJson'
      | 'startTime'
      | 'periodDuration'
      | 'breakDuration'
      | 'breakAfterPeriods'
      | 'rulesJson'
      | 'schoolBlocksJson'
      | 'teacherTimeOffJson'
      | 'teacherMaxPeriodsJson'
      | 'teacherCodesJson'
      | 'subjectColorsJson'
      | 'classroomCampusJson'
      | 'signatureJson'
    >
  >,
): Promise<TimetablePlan> {
  return api.patch<TimetablePlan>(`/timetable/plans/${planId}`, payload);
}

export function setTimetableStatus(
  planId: string,
  status: TimetableStatus,
): Promise<TimetablePlan> {
  return api.patch<TimetablePlan>(`/timetable/plans/${planId}/status`, { status });
}

export function createTimetableCampus(
  planId: string,
  payload: { code: string; name: string },
): Promise<TimetableCampus> {
  return api.post<TimetableCampus>(`/timetable/plans/${planId}/campuses`, payload);
}

export function deleteTimetableCampus(id: string): Promise<{ ok: boolean }> {
  return api.delete<{ ok: boolean }>(`/timetable/campuses/${id}`);
}

export function createTimetableRoom(
  planId: string,
  payload: { code: string; name: string; campusId?: string | null; notes?: string | null },
): Promise<TimetableRoom> {
  return api.post<TimetableRoom>(`/timetable/plans/${planId}/rooms`, payload);
}

export function deleteTimetableRoom(id: string): Promise<{ ok: boolean }> {
  return api.delete<{ ok: boolean }>(`/timetable/rooms/${id}`);
}

export function createTimetableLesson(
  planId: string,
  payload: Omit<TimetableLesson, 'id'>,
): Promise<TimetableLesson> {
  return api.post<TimetableLesson>(`/timetable/plans/${planId}/lessons`, payload);
}

export function updateTimetableLesson(
  id: string,
  payload: Partial<Omit<TimetableLesson, 'id'>>,
): Promise<TimetableLesson> {
  return api.patch<TimetableLesson>(`/timetable/lessons/${id}`, payload);
}

export function deleteTimetableLesson(id: string): Promise<{ ok: boolean }> {
  return api.delete<{ ok: boolean }>(`/timetable/lessons/${id}`);
}

export function syncTimetableLessons(
  planId: string,
  payload?: { defaultCount?: number; defaultLength?: number },
): Promise<{ ok: boolean; created: number; totalAcademicAssignments: number }> {
  return api.post(`/timetable/plans/${planId}/lessons/sync`, payload ?? {});
}

export function saveTimetableSlots(
  planId: string,
  slots: TimetableSlot[],
): Promise<{ ok: boolean; count: number; slots: TimetableSlot[] }> {
  return api.put(`/timetable/plans/${planId}/slots`, {
    slots: slots.map((s) => ({
      lessonId: s.lessonId,
      cardIndex: s.cardIndex,
      day: s.day,
      startPeriod: s.startPeriod,
      length: s.length,
      roomId: s.roomId || null,
      locked: Boolean(s.locked),
    })),
  });
}

export interface MyTeacherScheduleResponse {
  teacher: { id: string; name: string } | null;
  published: boolean;
  plan: {
    id: string;
    name: string;
    academicYear: string;
    term: string | null;
    daysConfig: { day: number; label: string; periods: number }[];
    startTime: string;
    periodDuration: number;
    breakDuration: number;
    breakAfterPeriods: number[];
    publishedAt: string | null;
  } | null;
  slots: {
    id: string;
    day: number;
    startPeriod: number;
    length: number;
    subjectCode: string;
    subjectName: string;
    subjectColor: string;
    classrooms: string[];
    roomCode: string | null;
    roomName: string | null;
  }[];
}

export function fetchMyTeacherSchedule(): Promise<MyTeacherScheduleResponse> {
  return api.get<MyTeacherScheduleResponse>('/timetable/my-schedule');
}
