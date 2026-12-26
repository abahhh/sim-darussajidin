import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Access } from '../access/permissions/access.js';
import type { TimetableDayConfig } from './timetable.types.js';

@Injectable()
export class TimetableQueryService {
  constructor(private readonly prisma: PrismaService) {}

  async myTeacherSchedule(access: Access) {
    const teacher = await this.prisma.teacher.findFirst({
      where: { schoolId: access.schoolId, userId: access.userId },
      select: { id: true, name: true },
    });

    const plan = await this.prisma.timetablePlan.findFirst({
      where: { schoolId: access.schoolId, status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      include: {
        academicYear: { select: { id: true, name: true } },
        term: { select: { id: true, name: true } },
        rooms: { select: { id: true, code: true, name: true } },
        lessons: {
          where: teacher
            ? { teacherId: teacher.id }
            : { id: '00000000-0000-0000-0000-000000000000' },
          include: {
            subject: { select: { id: true, code: true, name: true } },
          },
        },
        slots: {
          where: teacher
            ? { lesson: { teacherId: teacher.id } }
            : { id: '00000000-0000-0000-0000-000000000000' },
          orderBy: [{ day: 'asc' }, { startPeriod: 'asc' }],
        },
      },
    });

    if (!plan || !teacher) {
      return { teacher, published: false, plan: null, slots: [] };
    }

    const allClassroomIds = [
      ...new Set(plan.lessons.flatMap((l) => l.classroomIds)),
    ];
    const classrooms =
      allClassroomIds.length > 0
        ? await this.prisma.classroom.findMany({
            where: { id: { in: allClassroomIds } },
            select: { id: true, name: true },
          })
        : [];
    const classMap = new Map(classrooms.map((c) => [c.id, c.name]));
    const roomMap = new Map(plan.rooms.map((r) => [r.id, r]));
    const lessonMap = new Map(plan.lessons.map((l) => [l.id, l]));
    const subjectColors = (plan.subjectColorsJson ?? {}) as Record<string, string>;

    return {
      teacher,
      published: true,
      plan: {
        id: plan.id,
        name: plan.name,
        academicYear: plan.academicYear.name,
        term: plan.term?.name ?? null,
        daysConfig: plan.daysConfigJson as unknown as TimetableDayConfig[],
        startTime: plan.startTime,
        periodDuration: plan.periodDuration,
        breakDuration: plan.breakDuration,
        breakAfterPeriods: plan.breakAfterPeriods,
        publishedAt: plan.publishedAt,
      },
      slots: plan.slots.map((s) => {
        const lesson = lessonMap.get(s.lessonId);
        const room = s.roomId
          ? roomMap.get(s.roomId)
          : lesson?.roomId
            ? roomMap.get(lesson.roomId)
            : null;
        return {
          id: s.id,
          day: s.day,
          startPeriod: s.startPeriod,
          length: s.length,
          subjectCode: lesson?.subject.code ?? '',
          subjectName: lesson?.subject.name ?? '',
          subjectColor: lesson
            ? (subjectColors[lesson.subjectId] ?? '#059669')
            : '#059669',
          classrooms: (lesson?.classroomIds ?? []).map(
            (id) => classMap.get(id) ?? id,
          ),
          roomCode: room?.code ?? null,
          roomName: room?.name ?? null,
          weekType: lesson?.weekType ?? 'ALL',
        };
      }),
    };
  }

  async portalStudentSchedule(schoolId: string, studentId: string) {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        schoolId,
        studentId,
        status: 'ACTIVE',
      },
      orderBy: { academicYear: { startDate: 'desc' } },
      include: {
        classroom: { select: { id: true, name: true } },
        academicYear: { select: { id: true, name: true } },
      },
    });

    if (!enrollment) {
      return { published: false, classroom: null, plan: null, slots: [] };
    }

    const plan = await this.prisma.timetablePlan.findFirst({
      where: {
        schoolId,
        academicYearId: enrollment.academicYearId,
        status: 'PUBLISHED',
      },
      orderBy: { publishedAt: 'desc' },
      include: {
        term: { select: { id: true, name: true } },
        rooms: { select: { id: true, code: true, name: true } },
        lessons: {
          where: { classroomIds: { has: enrollment.classroomId } },
          include: {
            subject: { select: { id: true, code: true, name: true } },
            teacher: { select: { id: true, name: true } },
          },
        },
        slots: {
          where: {
            lesson: { classroomIds: { has: enrollment.classroomId } },
          },
          orderBy: [{ day: 'asc' }, { startPeriod: 'asc' }],
        },
      },
    });

    if (!plan) {
      return {
        published: false,
        classroom: enrollment.classroom,
        plan: null,
        slots: [],
      };
    }

    const roomMap = new Map(plan.rooms.map((r) => [r.id, r]));
    const lessonMap = new Map(plan.lessons.map((l) => [l.id, l]));
    const subjectColors = (plan.subjectColorsJson ?? {}) as Record<string, string>;

    return {
      published: true,
      classroom: enrollment.classroom,
      plan: {
        id: plan.id,
        name: plan.name,
        academicYear: enrollment.academicYear.name,
        term: plan.term?.name ?? null,
        daysConfig: plan.daysConfigJson as unknown as TimetableDayConfig[],
        startTime: plan.startTime,
        periodDuration: plan.periodDuration,
        breakDuration: plan.breakDuration,
        breakAfterPeriods: plan.breakAfterPeriods,
        publishedAt: plan.publishedAt,
      },
      slots: plan.slots.map((s) => {
        const lesson = lessonMap.get(s.lessonId);
        const room = s.roomId
          ? roomMap.get(s.roomId)
          : lesson?.roomId
            ? roomMap.get(lesson.roomId)
            : null;
        return {
          id: s.id,
          day: s.day,
          startPeriod: s.startPeriod,
          length: s.length,
          subjectCode: lesson?.subject.code ?? '',
          subjectName: lesson?.subject.name ?? '',
          subjectColor: lesson
            ? (subjectColors[lesson.subjectId] ?? '#059669')
            : '#059669',
          teacherName: lesson?.teacher.name ?? '',
          roomCode: room?.code ?? null,
          roomName: room?.name ?? null,
          movingGroup: lesson?.movingGroup ?? null,
          weekType: lesson?.weekType ?? 'ALL',
        };
      }),
    };
  }
}
