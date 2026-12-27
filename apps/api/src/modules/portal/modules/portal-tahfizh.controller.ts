import { BadRequestException, Controller, Get, Header, NotFoundException, Query, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { parseYmd, todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { examResult } from '../../tahfizh/exams/exam-math.js';
import { tahfizhLevel } from '../../tahfizh/grades/grade-math.js';
import { attendancePercent, monthPeriods, percent } from '../../tahfizh/recaps/period.js';
import { RecapMonthDto } from '../../tahfizh/recaps/recaps.dto.js';
import { CurrentStudent, RequirePortalModule, type StudentSessionContext } from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/tahfizh')
export class PortalTahfizhController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('reports')
  @Header('Cache-Control', 'private, no-store')
  @RequirePortalModule('tahfizh')
  async reports(@CurrentStudent() context: StudentSessionContext) {
    const rows = await this.prisma.tahfizhSemesterGrade.findMany({
      where: { schoolId: context.schoolId, studentId: context.studentId, publishedAt: { not: null } },
      select: { id: true, snapshot: true, publishedAt: true },
      orderBy: { publishedAt: 'desc' },
    });
    return { reports: rows.map(row => {
      const snapshot = row.snapshot as unknown as { term: { id: string; name: string; year: string }; result: { score: number; grade: string } };
      return { id: row.id, term: snapshot.term, result: snapshot.result, publishedAt: row.publishedAt!.toISOString() };
    }) };
  }

  @Get('reports/:id')
  @Header('Cache-Control', 'private, no-store')
  @RequirePortalModule('tahfizh')
  async report(@CurrentStudent() context: StudentSessionContext, @UuidParam('id') id: string) {
    const row = await this.prisma.tahfizhSemesterGrade.findFirst({
      where: { id, schoolId: context.schoolId, studentId: context.studentId, publishedAt: { not: null } },
      select: { id: true, snapshot: true, publishedAt: true, updatedAt: true, publicationSettings: true, school: { select: { name: true } } },
    });
    if (!row || !row.publishedAt || !row.publicationSettings)
      throw new NotFoundException('Rapor belum tersedia atau telah ditarik');
    return { id: row.id, snapshot: row.snapshot, publishedAt: row.publishedAt.toISOString(), savedAt: row.updatedAt.toISOString(), publicationSettings: row.publicationSettings, schoolName: row.school.name };
  }

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @RequirePortalModule('tahfizh')
  async overview(@CurrentStudent() context: StudentSessionContext, @Query() query: RecapMonthDto) {
    // The student and school IDs are exclusively from the authenticated session.
    const { schoolId, studentId } = context;
    const scope = { schoolId, studentId };
    const school = await this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { timezone: true } });
    const today = todayIn(school.timezone);
    const month = query.month ?? today.slice(0, 7);
    const periods = monthPeriods(month).filter(p => p.start <= today);
    if (!periods.length) throw new BadRequestException('Bulan belum dimulai');
    const start = parseYmd(month + '-01');
    const until = parseYmd(periods[periods.length - 1]!.start);
    const [membership, baseline, target, records, totals, examScores] = await Promise.all([
      this.prisma.tahfizhMembership.findFirst({
        where: { ...scope, halaqah: { schoolId } },
        select: { halaqah: { select: { name: true, isActive: true, musyrif: { select: { name: true } } } } },
      }),
      this.prisma.tahfizhBaseline.findFirst({ where: scope, select: { initialBlocks: true, startMonth: true } }),
      this.prisma.tahfizhMonthlyTarget.findFirst({ where: { ...scope, month: start }, select: { targetBlocks: true } }),
      this.prisma.tahfizhWeeklyRecap.findMany({
        where: { ...scope, periodStart: { gte: start, lte: until } },
        select: { periodStart: true, present: true, absent: true, baid: true, qarib: true, ziyadah: true, achievedBlocks: true },
        orderBy: { periodStart: 'asc' },
      }),
      this.prisma.tahfizhWeeklyRecap.aggregate({ where: { ...scope, periodStart: { lte: until } }, _sum: { achievedBlocks: true } }),
      this.prisma.tahfizhExamScore.findMany({ where: scope, select: { page: true, score: true } }),
    ]);
    const applicable = baseline !== null && baseline.startMonth <= start;
    const totalBlocks = applicable && baseline ? baseline.initialBlocks + (totals._sum.achievedBlocks ?? 0) : null;
    const sum = (get: (r: (typeof records)[number]) => number) => records.reduce((n, r) => n + get(r), 0);
    const present = sum(r => r.present);
    const absent = sum(r => r.absent);
    const achievedBlocks = records.length ? sum(r => r.achievedBlocks) : null;
    const targetBlocks = target?.targetBlocks ?? null;
    const byStart = new Map(records.map(r => [r.periodStart.toISOString().slice(0, 10), r]));
    const exams = examResult(1, examScores);
    return {
      month, today, halaqah: membership?.halaqah ?? null,
      totalBlocks, level: tahfizhLevel(totalBlocks),
      monthly: {
        recordCount: records.length, present, absent,
        attendance: attendancePercent(present, absent),
        targetBlocks, achievedBlocks,
        achievement: applicable && achievedBlocks !== null && targetBlocks !== null ? percent(achievedBlocks, targetBlocks) : null,
        baid: records.length ? sum(r => r.baid) : null,
        qarib: records.length ? sum(r => r.qarib) : null,
        ziyadah: records.length ? sum(r => r.ziyadah) : null,
      },
      weeks: periods.map(period => {
        const record = byStart.get(period.start);
        return { ...period, record: record ? {
          present: record.present, absent: record.absent, baid: record.baid, qarib: record.qarib, ziyadah: record.ziyadah,
          achievedBlocks: record.achievedBlocks, attendance: attendancePercent(record.present, record.absent),
        } : null };
      }),
      // Scores have no exam-period field in the existing schema, so this is cumulative and not month-scoped.
      exams: { testedPages: exams.overall.count, average: exams.overall.average, juz: exams.juzSummaries.map(j => ({ juz: j.juz, count: j.count, average: j.average })) },
    };
  }
}
