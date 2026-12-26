import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Access } from '../access/permissions/access.js';
import type {
  CreateTimetableCampusDto,
  CreateTimetableRoomDto,
  UpdateTimetableCampusDto,
  UpdateTimetableRoomDto,
} from './dto/timetable.dto.js';

@Injectable()
export class TimetableResourcesService {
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
}
