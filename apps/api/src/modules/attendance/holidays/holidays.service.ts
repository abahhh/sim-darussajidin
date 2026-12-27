import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { diffDays, eachDay, parseDateParam, toYmd } from '../shared/attendance-dates.js';
import {
  BulkDeleteHolidaysDto,
  CreateHolidayDto,
  GenerateIndonesiaHolidaysDto,
  ListHolidaysQueryDto,
  UpdateHolidayDto,
  UpdateHolidayRangeDto,
} from './dto/holiday.dto.js';
import { getIndonesiaHolidays } from './indonesia-holidays.js';

export interface HolidayView {
  id: string;
  date: string;
  name: string;
}

export interface GenerateHolidaysResult {
  year: number;
  created: HolidayView[];
  createdCount: number;
  skippedCount: number;
  complete: boolean;
}

@Injectable()
export class HolidaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listHolidays(access: Access, q: ListHolidaysQueryDto): Promise<HolidayView[]> {
    const from = q.from ? parseDateParam(q.from) : undefined;
    const to = q.to ? parseDateParam(q.to) : undefined;
    const rows = await this.prisma.schoolHoliday.findMany({
      where: {
        schoolId: access.schoolId,
        ...(from || to
          ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: { date: 'asc' },
      take: 400,
    });
    return rows.map((h) => ({ id: h.id, date: toYmd(h.date), name: h.name }));
  }

  async createHoliday(access: Access, dto: CreateHolidayDto): Promise<HolidayView[]> {
    const start = parseDateParam(dto.date);
    const end = dto.endDate ? parseDateParam(dto.endDate) : start;
    const span = diffDays(end, start);
    if (span < 0) {
      throw new BadRequestException('Tanggal selesai harus sama atau setelah tanggal mulai');
    }
    if (span >= 90) {
      throw new BadRequestException('Rentang hari libur maksimal 90 hari per penambahan');
    }

    const dates = eachDay(start, end);
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, date: { in: dates } },
        select: { date: true },
      });
      const existingSet = new Set(existing.map((e) => toYmd(e.date)));
      const toCreate = dates.filter((d) => !existingSet.has(toYmd(d)));

      if (toCreate.length === 0) {
        throw new ConflictException(
          dates.length === 1
            ? 'Tanggal tersebut sudah terdaftar sebagai hari libur'
            : 'Semua tanggal dalam rentang tersebut sudah terdaftar sebagai hari libur',
        );
      }

      const created: HolidayView[] = [];
      for (const d of toCreate) {
        const h = await tx.schoolHoliday.create({
          data: { schoolId: access.schoolId, date: d, name: dto.name },
        });
        created.push({ id: h.id, date: toYmd(h.date), name: h.name });
      }

      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.create',
        entity: 'school_holiday',
        entityId: created[0].id,
        after: {
          from: dto.date,
          to: toYmd(end),
          count: created.length,
          name: dto.name,
        },
      });
      return created;
    });
  }

  async updateHoliday(
    access: Access,
    id: string,
    dto: UpdateHolidayDto,
  ): Promise<HolidayView> {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.schoolHoliday.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!found) throw new NotFoundException('Hari libur tidak ditemukan');

      const nextDate = dto.date ? parseDateParam(dto.date) : found.date;
      const nextName = dto.name ?? found.name;
      if (toYmd(nextDate) !== toYmd(found.date)) {
        const clash = await tx.schoolHoliday.findFirst({
          where: { schoolId: access.schoolId, date: nextDate, id: { not: id } },
          select: { id: true },
        });
        if (clash) {
          throw new ConflictException('Tanggal tersebut sudah terdaftar sebagai hari libur');
        }
      }

      const updated = await tx.schoolHoliday.update({
        where: { id },
        data: { date: nextDate, name: nextName },
      });
      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.update',
        entity: 'school_holiday',
        entityId: id,
        before: { date: toYmd(found.date), name: found.name },
        after: { date: toYmd(updated.date), name: updated.name },
      });
      return { id: updated.id, date: toYmd(updated.date), name: updated.name };
    });
  }

  async updateHolidayRange(
    access: Access,
    dto: UpdateHolidayRangeDto,
  ): Promise<HolidayView[]> {
    const start = parseDateParam(dto.date);
    const end = dto.endDate ? parseDateParam(dto.endDate) : start;
    const span = diffDays(end, start);
    if (span < 0) {
      throw new BadRequestException('Tanggal selesai harus sama atau setelah tanggal mulai');
    }
    if (span >= 90) {
      throw new BadRequestException('Rentang hari libur maksimal 90 hari per penambahan');
    }
    const dates = eachDay(start, end);

    return this.prisma.$transaction(async (tx) => {
      const owned = await tx.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, id: { in: dto.ids } },
        select: { id: true },
      });
      if (owned.length === 0) {
        throw new NotFoundException('Hari libur tidak ditemukan');
      }
      const ownedIds = owned.map((o) => o.id);
      const clash = await tx.schoolHoliday.findFirst({
        where: {
          schoolId: access.schoolId,
          date: { in: dates },
          id: { notIn: ownedIds },
        },
        select: { date: true, name: true },
      });
      if (clash) {
        throw new ConflictException(
          `Tanggal ${toYmd(clash.date)} sudah terdaftar sebagai "${clash.name}"`,
        );
      }

      await tx.schoolHoliday.deleteMany({
        where: { schoolId: access.schoolId, id: { in: ownedIds } },
      });
      const created: HolidayView[] = [];
      for (const d of dates) {
        const h = await tx.schoolHoliday.create({
          data: { schoolId: access.schoolId, date: d, name: dto.name },
        });
        created.push({ id: h.id, date: toYmd(h.date), name: h.name });
      }
      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.update_range',
        entity: 'school_holiday',
        entityId: created[0].id,
        after: { from: dto.date, to: toYmd(end), count: created.length, name: dto.name },
      });
      return created;
    });
  }

  async bulkDeleteHolidays(access: Access, dto: BulkDeleteHolidaysDto): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const owned = await tx.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, id: { in: dto.ids } },
        select: { id: true, date: true, name: true },
      });
      if (owned.length === 0) throw new NotFoundException('Hari libur tidak ditemukan');
      await tx.schoolHoliday.deleteMany({
        where: { schoolId: access.schoolId, id: { in: owned.map((o) => o.id) } },
      });
      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.bulk_delete',
        entity: 'school_holiday',
        entityId: owned[0].id,
        before: { count: owned.length, name: owned[0].name },
      });
    });
  }

  async deleteHoliday(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const found = await tx.schoolHoliday.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!found) throw new NotFoundException('Hari libur tidak ditemukan');
      await tx.schoolHoliday.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.delete',
        entity: 'school_holiday',
        entityId: id,
        before: { date: toYmd(found.date), name: found.name },
      });
    });
  }

  async generateIndonesiaHolidays(
    access: Access,
    dto: GenerateIndonesiaHolidaysDto,
  ): Promise<GenerateHolidaysResult> {
    const includeCuti = dto.includeCutiBersama === true;
    const { items, complete } = getIndonesiaHolidays(dto.year, includeCuti);
    const parsedDates = items.map((item) => ({
      dateObj: parseDateParam(item.date),
      ymd: item.date,
      name: item.name,
    }));

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.schoolHoliday.findMany({
        where: {
          schoolId: access.schoolId,
          date: { in: parsedDates.map((d) => d.dateObj) },
        },
        select: { date: true },
      });
      const existingSet = new Set(existing.map((e) => toYmd(e.date)));
      const toCreate = parsedDates.filter((d) => !existingSet.has(d.ymd));

      const created: HolidayView[] = [];
      for (const item of toCreate) {
        const h = await tx.schoolHoliday.create({
          data: { schoolId: access.schoolId, date: item.dateObj, name: item.name },
        });
        created.push({ id: h.id, date: toYmd(h.date), name: h.name });
      }

      if (created.length > 0) {
        await this.audit.logAccess(tx, access, {
          action: 'attendance.holiday.generate_indonesia',
          entity: 'school_holiday',
          entityId: created[0].id,
          after: {
            year: dto.year,
            includeCutiBersama: includeCuti,
            createdCount: created.length,
            skippedCount: parsedDates.length - created.length,
          },
        });
      }

      return {
        year: dto.year,
        created,
        createdCount: created.length,
        skippedCount: parsedDates.length - created.length,
        complete,
      };
    });
  }
}
