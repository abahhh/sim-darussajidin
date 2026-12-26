import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentAccess } from '../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../access/permissions/access.js';
import {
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
import { TimetableService } from './timetable.service.js';

@RequireModule('timetable')
@Controller('timetable')
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @RequirePermission('timetable.schedule.read')
  @Get('workspace')
  getWorkspace(
    @CurrentAccess() access: Access,
    @Query() q: GetTimetableWorkspaceDto,
  ) {
    return this.timetable.getWorkspace(access, q);
  }

  @RequirePermission('timetable.schedule.read')
  @Get('my-schedule')
  mySchedule(@CurrentAccess() access: Access) {
    return this.timetable.myTeacherSchedule(access);
  }

  @RequirePermission('timetable.schedule.manage')
  @Patch('plans/:planId')
  updatePlan(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: UpdateTimetablePlanDto,
  ) {
    return this.timetable.updatePlan(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.publish')
  @Patch('plans/:planId/status')
  setStatus(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: SetTimetableStatusDto,
  ) {
    return this.timetable.setStatus(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Post('plans/:planId/campuses')
  createCampus(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: CreateTimetableCampusDto,
  ) {
    return this.timetable.createCampus(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Patch('campuses/:id')
  updateCampus(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdateTimetableCampusDto,
  ) {
    return this.timetable.updateCampus(access, id, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Delete('campuses/:id')
  deleteCampus(@CurrentAccess() access: Access, @UuidParam('id') id: string) {
    return this.timetable.deleteCampus(access, id);
  }

  @RequirePermission('timetable.schedule.manage')
  @Post('plans/:planId/rooms')
  createRoom(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: CreateTimetableRoomDto,
  ) {
    return this.timetable.createRoom(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Patch('rooms/:id')
  updateRoom(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdateTimetableRoomDto,
  ) {
    return this.timetable.updateRoom(access, id, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Delete('rooms/:id')
  deleteRoom(@CurrentAccess() access: Access, @UuidParam('id') id: string) {
    return this.timetable.deleteRoom(access, id);
  }

  @RequirePermission('timetable.schedule.manage')
  @Post('plans/:planId/lessons')
  createLesson(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: CreateTimetableLessonDto,
  ) {
    return this.timetable.createLesson(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Post('plans/:planId/lessons/sync')
  syncLessons(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: SyncTimetableLessonsDto,
  ) {
    return this.timetable.syncLessonsFromAcademic(access, planId, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Patch('lessons/:id')
  updateLesson(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdateTimetableLessonDto,
  ) {
    return this.timetable.updateLesson(access, id, dto);
  }

  @RequirePermission('timetable.schedule.manage')
  @Delete('lessons/:id')
  deleteLesson(@CurrentAccess() access: Access, @UuidParam('id') id: string) {
    return this.timetable.deleteLesson(access, id);
  }

  @RequirePermission('timetable.schedule.manage')
  @Put('plans/:planId/slots')
  saveSlots(
    @CurrentAccess() access: Access,
    @UuidParam('planId') planId: string,
    @Body() dto: SaveTimetableSlotsDto,
  ) {
    return this.timetable.saveSlots(access, planId, dto);
  }
}
