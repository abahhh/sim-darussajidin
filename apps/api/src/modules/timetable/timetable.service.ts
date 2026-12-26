import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Access } from '../access/permissions/access.js';
import type {
  CreateTimetableCampusDto,
  CreateTimetableLessonDto,
  CreateTimetableRoomDto,
  GetTimetableWorkspaceDto,
  SaveTimetableSlotsDto,
  SetTimetableStatusDto,
  SyncTimetableLessonsDto,
  UpdateTimetableCampusDto,
  UpdateTimetableLessonDto,
  UpdateTimetablePlanDto,
  UpdateTimetableRoomDto,
} from './dto/timetable.dto.js';
import { TimetableQueryService } from './timetable-query.service.js';
import { TimetableResourcesService } from './timetable-resources.service.js';
import { DEFAULT_TIMETABLE_RULES, defaultDaysConfig } from './timetable.types.js';

const SUBJECT_PALETTE = [
  '#059669',
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#dc2626',
  '#4f46e5',
  '#65a30d',
  '#ea580c',
  '#0d9488',
  '#9333ea',
];

function makeTeacherCode(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'GRU';
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return parts
    .slice(0, 3)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

@Injectable()
export class TimetableService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly query: TimetableQueryService,
    private readonly resources: TimetableResourcesService,
  ) {}

  private async ensurePlanAccess(schoolId: string, planId: string) {
    const plan = await this.prisma.timetablePlan.findFirst({
      where: { id: planId, schoolId },
    });
    if (!plan) {
      throw new NotFoundException('Rencana jadwal pelajaran tidak ditemukan.');
    }
    return plan;
  }

  async getWorkspace(access: Access, q: GetTimetableWorkspaceDto) {
    const { schoolId } = access;

    const [school, academicYears, teachers, subjects] = await Promise.all([
      this.prisma.school.findUnique({
        where: { id: schoolId },
        select: { id: true, name: true },
      }),
      this.prisma.academicYear.findMany({
        where: { schoolId },
        orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
        include: {
          terms: {
            orderBy: [{ isActive: 'desc' }, { startDate: 'asc' }],
          },
        },
      }),
      this.prisma.teacher.findMany({
        where: { schoolId, status: 'ACTIVE' },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          nip: true,
          ptkType: true,
          subjectSpecialty: true,
          userId: true,
        },
      }),
      this.prisma.academicSubject.findMany({
        where: { schoolId, isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          code: true,
          name: true,
          group: true,
        },
      }),
    ]);

    const selectedYear =
      (q.academicYearId
        ? academicYears.find((y) => y.id === q.academicYearId)
        : undefined) ??
      academicYears.find((y) => y.isActive) ??
      academicYears[0] ??
      null;

    if (!selectedYear) {
      return {
        school,
        academicYears: [],
        selectedAcademicYearId: null,
        selectedTermId: null,
        classrooms: [],
        teachers,
        subjects,
        plan: null,
      };
    }

    const selectedTerm =
      (q.termId
        ? selectedYear.terms.find((t) => t.id === q.termId)
        : undefined) ??
      selectedYear.terms.find((t) => t.isActive) ??
      selectedYear.terms[0] ??
      null;

    const classrooms = await this.prisma.classroom.findMany({
      where: { schoolId, academicYearId: selectedYear.id },
      orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        gradeLevel: { select: { id: true, name: true, order: true } },
        major: { select: { id: true, code: true, name: true } },
        homeroomTeacher: { select: { id: true, name: true } },
      },
    });

    let plan = await this.prisma.timetablePlan.findFirst({
      where: {
        schoolId,
        academicYearId: selectedYear.id,
        termId: selectedTerm ? selectedTerm.id : null,
      },
      include: {
        campuses: { orderBy: { code: 'asc' } },
        rooms: { orderBy: { code: 'asc' } },
        lessons: { orderBy: { createdAt: 'asc' } },
        slots: { orderBy: [{ day: 'asc' }, { startPeriod: 'asc' }] },
      },
    });

    if (!plan) {
      const defaultTeacherCodes: Record<string, string> = {};
      for (const t of teachers) {
        defaultTeacherCodes[t.id] = makeTeacherCode(t.name);
      }
      const defaultSubjectColors: Record<string, string> = {};
      subjects.forEach((s, idx) => {
        defaultSubjectColors[s.id] = SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length];
      });

      plan = await this.prisma.timetablePlan.create({
        data: {
          schoolId,
          academicYearId: selectedYear.id,
          termId: selectedTerm ? selectedTerm.id : null,
          name: selectedTerm
            ? `Jadwal ${selectedYear.name} - ${selectedTerm.name}`
            : `Jadwal ${selectedYear.name}`,
          status: 'DRAFT',
          dayPattern: 'MON_FRI',
          daysConfigJson: defaultDaysConfig('MON_FRI') as unknown as Prisma.InputJsonValue,
          startTime: '07:00',
          periodDuration: 45,
          breakDuration: 15,
          breakAfterPeriods: [4, 6],
          rulesJson: DEFAULT_TIMETABLE_RULES as unknown as Prisma.InputJsonValue,
          schoolBlocksJson: [],
          teacherTimeOffJson: {},
          teacherMaxPeriodsJson: {},
          teacherCodesJson: defaultTeacherCodes,
          subjectColorsJson: defaultSubjectColors,
          classroomCampusJson: {},
          signatureJson: {},
        },
        include: {
          campuses: { orderBy: { code: 'asc' } },
          rooms: { orderBy: { code: 'asc' } },
          lessons: { orderBy: { createdAt: 'asc' } },
          slots: { orderBy: [{ day: 'asc' }, { startPeriod: 'asc' }] },
        },
      });
    }

    return {
      school,
      academicYears,
      selectedAcademicYearId: selectedYear.id,
      selectedTermId: selectedTerm?.id ?? null,
      classrooms,
      teachers,
      subjects,
      plan,
    };
  }

  async updatePlan(access: Access, planId: string, dto: UpdateTimetablePlanDto) {
    await this.ensurePlanAccess(access.schoolId, planId);

    const data: Prisma.TimetablePlanUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.dayPattern !== undefined) {
      data.dayPattern = dto.dayPattern;
      if (dto.daysConfigJson === undefined) {
        data.daysConfigJson = defaultDaysConfig(
          dto.dayPattern,
        ) as unknown as Prisma.InputJsonValue;
      }
    }
    if (dto.daysConfigJson !== undefined) {
      data.daysConfigJson = dto.daysConfigJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.startTime !== undefined) data.startTime = dto.startTime;
    if (dto.periodDuration !== undefined) data.periodDuration = dto.periodDuration;
    if (dto.breakDuration !== undefined) data.breakDuration = dto.breakDuration;
    if (dto.breakAfterPeriods !== undefined) {
      data.breakAfterPeriods = [...new Set(dto.breakAfterPeriods)].sort((a, b) => a - b);
    }
    if (dto.rulesJson !== undefined) {
      data.rulesJson = {
        ...DEFAULT_TIMETABLE_RULES,
        ...dto.rulesJson,
      };
    }
    if (dto.schoolBlocksJson !== undefined) {
      data.schoolBlocksJson = dto.schoolBlocksJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.teacherTimeOffJson !== undefined) {
      data.teacherTimeOffJson = dto.teacherTimeOffJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.teacherMaxPeriodsJson !== undefined) {
      data.teacherMaxPeriodsJson = dto.teacherMaxPeriodsJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.teacherCodesJson !== undefined) {
      data.teacherCodesJson = dto.teacherCodesJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.subjectColorsJson !== undefined) {
      data.subjectColorsJson = dto.subjectColorsJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.classroomCampusJson !== undefined) {
      data.classroomCampusJson = dto.classroomCampusJson as unknown as Prisma.InputJsonValue;
    }
    if (dto.signatureJson !== undefined) {
      data.signatureJson = dto.signatureJson as unknown as Prisma.InputJsonValue;
    }

    return this.prisma.timetablePlan.update({
      where: { id: planId },
      data,
    });
  }

  async setStatus(access: Access, planId: string, dto: SetTimetableStatusDto) {
    const plan = await this.ensurePlanAccess(access.schoolId, planId);

    if (dto.status === 'PUBLISHED') {
      const slotCount = await this.prisma.timetableSlot.count({
        where: { planId: plan.id, schoolId: access.schoolId },
      });
      if (slotCount === 0) {
        throw new BadRequestException(
          'Belum ada kartu jadwal yang terpasang. Generate atau tempatkan jadwal terlebih dahulu sebelum menerbitkan.',
        );
      }
    }

    return this.prisma.timetablePlan.update({
      where: { id: plan.id },
      data: {
        status: dto.status,
        publishedAt: dto.status === 'PUBLISHED' ? new Date() : plan.publishedAt,
      },
    });
  }

  // ---- Campuses & Rooms ----

  createCampus(access: Access, planId: string, dto: CreateTimetableCampusDto) {
    return this.resources.createCampus(access, planId, dto);
  }

  updateCampus(access: Access, campusId: string, dto: UpdateTimetableCampusDto) {
    return this.resources.updateCampus(access, campusId, dto);
  }

  deleteCampus(access: Access, campusId: string) {
    return this.resources.deleteCampus(access, campusId);
  }

  createRoom(access: Access, planId: string, dto: CreateTimetableRoomDto) {
    return this.resources.createRoom(access, planId, dto);
  }

  updateRoom(access: Access, roomId: string, dto: UpdateTimetableRoomDto) {
    return this.resources.updateRoom(access, roomId, dto);
  }

  deleteRoom(access: Access, roomId: string) {
    return this.resources.deleteRoom(access, roomId);
  }

  // ---- Lessons (Beban Mengajar) ----

  async createLesson(access: Access, planId: string, dto: CreateTimetableLessonDto) {
    const plan = await this.ensurePlanAccess(access.schoolId, planId);
    const uniqueClassrooms = [...new Set(dto.classroomIds)];

    const [teacher, subject, classroomCount] = await Promise.all([
      this.prisma.teacher.findFirst({
        where: { id: dto.teacherId, schoolId: access.schoolId },
        select: { id: true },
      }),
      this.prisma.academicSubject.findFirst({
        where: { id: dto.subjectId, schoolId: access.schoolId },
        select: { id: true },
      }),
      this.prisma.classroom.count({
        where: {
          id: { in: uniqueClassrooms },
          schoolId: access.schoolId,
          academicYearId: plan.academicYearId,
        },
      }),
    ]);

    if (!teacher) throw new BadRequestException('Guru tidak ditemukan.');
    if (!subject) throw new BadRequestException('Mata pelajaran tidak ditemukan.');
    if (classroomCount !== uniqueClassrooms.length) {
      throw new BadRequestException('Sebagian kelas tidak ditemukan pada tahun ajaran ini.');
    }

    return this.prisma.timetableLesson.create({
      data: {
        schoolId: access.schoolId,
        planId,
        teacherId: dto.teacherId,
        subjectId: dto.subjectId,
        classroomIds: uniqueClassrooms,
        count: dto.count,
        length: dto.length,
        roomId: dto.roomId || null,
        movingGroup: dto.movingGroup?.trim() || null,
        weekType: dto.weekType ?? 'ALL',
        fixedDay: dto.fixedDay ?? null,
        fixedPeriod: dto.fixedPeriod ?? null,
      },
    });
  }

  async updateLesson(access: Access, lessonId: string, dto: UpdateTimetableLessonDto) {
    const lesson = await this.prisma.timetableLesson.findFirst({
      where: { id: lessonId, schoolId: access.schoolId },
    });
    if (!lesson) throw new NotFoundException('Tugas mengajar tidak ditemukan.');

    return this.prisma.timetableLesson.update({
      where: { id: lesson.id },
      data: {
        ...(dto.teacherId !== undefined ? { teacherId: dto.teacherId } : {}),
        ...(dto.subjectId !== undefined ? { subjectId: dto.subjectId } : {}),
        ...(dto.classroomIds !== undefined
          ? { classroomIds: [...new Set(dto.classroomIds)] }
          : {}),
        ...(dto.count !== undefined ? { count: dto.count } : {}),
        ...(dto.length !== undefined ? { length: dto.length } : {}),
        ...(dto.roomId !== undefined ? { roomId: dto.roomId || null } : {}),
        ...(dto.movingGroup !== undefined
          ? { movingGroup: dto.movingGroup?.trim() || null }
          : {}),
        ...(dto.weekType !== undefined ? { weekType: dto.weekType } : {}),
        ...(dto.fixedDay !== undefined ? { fixedDay: dto.fixedDay } : {}),
        ...(dto.fixedPeriod !== undefined ? { fixedPeriod: dto.fixedPeriod } : {}),
      },
    });
  }

  async deleteLesson(access: Access, lessonId: string) {
    const lesson = await this.prisma.timetableLesson.findFirst({
      where: { id: lessonId, schoolId: access.schoolId },
    });
    if (!lesson) throw new NotFoundException('Tugas mengajar tidak ditemukan.');
    await this.prisma.timetableLesson.delete({ where: { id: lesson.id } });
    return { ok: true };
  }

  async syncLessonsFromAcademic(
    access: Access,
    planId: string,
    dto: SyncTimetableLessonsDto,
  ) {
    const plan = await this.ensurePlanAccess(access.schoolId, planId);
    const defaultCount = dto.defaultCount ?? 2;
    const defaultLength = dto.defaultLength ?? 2;

    const [classSubjects, existingLessons] = await Promise.all([
      this.prisma.academicClassSubject.findMany({
        where: {
          schoolId: access.schoolId,
          teacherId: { not: null },
          classroom: { academicYearId: plan.academicYearId },
        },
        select: {
          classroomId: true,
          subjectId: true,
          teacherId: true,
        },
      }),
      this.prisma.timetableLesson.findMany({
        where: { planId: plan.id, schoolId: access.schoolId },
        select: { classroomIds: true, subjectId: true, teacherId: true },
      }),
    ]);

    const existingKeys = new Set<string>();
    for (const l of existingLessons) {
      for (const cid of l.classroomIds) {
        existingKeys.add(`${cid}:${l.subjectId}:${l.teacherId}`);
      }
    }

    const toCreate: Prisma.TimetableLessonCreateManyInput[] = [];
    for (const cs of classSubjects) {
      if (!cs.teacherId) continue;
      const key = `${cs.classroomId}:${cs.subjectId}:${cs.teacherId}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      toCreate.push({
        schoolId: access.schoolId,
        planId: plan.id,
        teacherId: cs.teacherId,
        subjectId: cs.subjectId,
        classroomIds: [cs.classroomId],
        count: defaultCount,
        length: defaultLength,
      });
    }

    if (toCreate.length > 0) {
      await this.prisma.timetableLesson.createMany({ data: toCreate });
    }

    return {
      ok: true,
      created: toCreate.length,
      totalAcademicAssignments: classSubjects.length,
    };
  }

  // ---- Save Slots (Atomic Replace) ----

  async saveSlots(access: Access, planId: string, dto: SaveTimetableSlotsDto) {
    const plan = await this.ensurePlanAccess(access.schoolId, planId);

    const validLessons = await this.prisma.timetableLesson.findMany({
      where: { planId: plan.id, schoolId: access.schoolId },
      select: { id: true, count: true },
    });
    const lessonMap = new Map(validLessons.map((l) => [l.id, l.count]));

    const dedup = new Set<string>();
    const rows: Prisma.TimetableSlotCreateManyInput[] = [];
    for (const s of dto.slots) {
      if (!lessonMap.has(s.lessonId)) {
        throw new BadRequestException('Terdapat kartu pelajaran yang tidak valid.');
      }
      const key = `${s.lessonId}:${s.cardIndex}`;
      if (dedup.has(key)) continue;
      dedup.add(key);
      rows.push({
        schoolId: access.schoolId,
        planId: plan.id,
        lessonId: s.lessonId,
        cardIndex: s.cardIndex,
        day: s.day,
        startPeriod: s.startPeriod,
        length: s.length,
        roomId: s.roomId || null,
        locked: Boolean(s.locked),
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.timetableSlot.deleteMany({
        where: { planId: plan.id, schoolId: access.schoolId },
      });
      if (rows.length > 0) {
        await tx.timetableSlot.createMany({ data: rows });
      }
    });

    const saved = await this.prisma.timetableSlot.findMany({
      where: { planId: plan.id, schoolId: access.schoolId },
      orderBy: [{ day: 'asc' }, { startPeriod: 'asc' }],
    });

    return { ok: true, count: saved.length, slots: saved };
  }

  // ---- Teacher & Student Portal Schedules ----

  myTeacherSchedule(access: Access) {
    return this.query.myTeacherSchedule(access);
  }

  portalStudentSchedule(schoolId: string, studentId: string) {
    return this.query.portalStudentSchedule(schoolId, studentId);
  }
}
