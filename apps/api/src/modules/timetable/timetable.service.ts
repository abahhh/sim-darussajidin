import {
  BadRequestException,
  ConflictException,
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
import {
  DEFAULT_TIMETABLE_RULES,
  defaultDaysConfig,
  type TimetableDayConfig,
  type TimetableDayPattern,
} from './timetable.types.js';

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
  constructor(private readonly prisma: PrismaService) {}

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
          dto.dayPattern as TimetableDayPattern,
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
      } as unknown as Prisma.InputJsonValue;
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

  // ---- Campuses ----

  async createCampus(access: Access, planId: string, dto: CreateTimetableCampusDto) {
    await this.ensurePlanAccess(access.schoolId, planId);
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.timetableCampus.findFirst({
      where: { planId, code },
    });
    if (existing) {
      throw new ConflictException(`Kode lokasi "${code}" sudah digunakan.`);
    }
    return this.prisma.timetableCampus.create({
      data: {
        schoolId: access.schoolId,
        planId,
        code,
        name: dto.name.trim(),
      },
    });
  }

  async updateCampus(access: Access, campusId: string, dto: UpdateTimetableCampusDto) {
    const campus = await this.prisma.timetableCampus.findFirst({
      where: { id: campusId, schoolId: access.schoolId },
    });
    if (!campus) throw new NotFoundException('Lokasi/kampus tidak ditemukan.');

    return this.prisma.timetableCampus.update({
      where: { id: campus.id },
      data: {
        ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      },
    });
  }

  async deleteCampus(access: Access, campusId: string) {
    const campus = await this.prisma.timetableCampus.findFirst({
      where: { id: campusId, schoolId: access.schoolId },
    });
    if (!campus) throw new NotFoundException('Lokasi/kampus tidak ditemukan.');
    await this.prisma.timetableCampus.delete({ where: { id: campus.id } });
    return { ok: true };
  }

  // ---- Rooms ----

  async createRoom(access: Access, planId: string, dto: CreateTimetableRoomDto) {
    await this.ensurePlanAccess(access.schoolId, planId);
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.timetableRoom.findFirst({
      where: { planId, code },
    });
    if (existing) {
      throw new ConflictException(`Kode ruang "${code}" sudah digunakan.`);
    }
    return this.prisma.timetableRoom.create({
      data: {
        schoolId: access.schoolId,
        planId,
        code,
        name: dto.name.trim(),
        campusId: dto.campusId || null,
        notes: dto.notes?.trim() || null,
      },
    });
  }

  async updateRoom(access: Access, roomId: string, dto: UpdateTimetableRoomDto) {
    const room = await this.prisma.timetableRoom.findFirst({
      where: { id: roomId, schoolId: access.schoolId },
    });
    if (!room) throw new NotFoundException('Ruang tidak ditemukan.');

    return this.prisma.timetableRoom.update({
      where: { id: room.id },
      data: {
        ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.campusId !== undefined ? { campusId: dto.campusId || null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
      },
    });
  }

  async deleteRoom(access: Access, roomId: string) {
    const room = await this.prisma.timetableRoom.findFirst({
      where: { id: roomId, schoolId: access.schoolId },
    });
    if (!room) throw new NotFoundException('Ruang tidak ditemukan.');
    await this.prisma.timetableRoom.delete({ where: { id: room.id } });
    return { ok: true };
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

  // ---- Teacher Self Schedule (Logged-in Staff/Teacher) ----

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
          where: teacher ? { teacherId: teacher.id } : { id: '00000000-0000-0000-0000-000000000000' },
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
        const room = s.roomId ? roomMap.get(s.roomId) : lesson?.roomId ? roomMap.get(lesson.roomId) : null;
        return {
          id: s.id,
          day: s.day,
          startPeriod: s.startPeriod,
          length: s.length,
          subjectCode: lesson?.subject.code ?? '',
          subjectName: lesson?.subject.name ?? '',
          subjectColor: lesson ? subjectColors[lesson.subjectId] ?? '#059669' : '#059669',
          classrooms: (lesson?.classroomIds ?? []).map((id) => classMap.get(id) ?? id),
          roomCode: room?.code ?? null,
          roomName: room?.name ?? null,
          weekType: lesson?.weekType ?? 'ALL',
        };
      }),
    };
  }

  // ---- Student Portal Schedule ----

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
          subjectColor: lesson ? subjectColors[lesson.subjectId] ?? '#059669' : '#059669',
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
