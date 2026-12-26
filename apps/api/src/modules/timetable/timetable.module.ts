import { Module } from '@nestjs/common';
import { TimetableController } from './timetable.controller.js';
import { TimetableQueryService } from './timetable-query.service.js';
import { TimetableResourcesService } from './timetable-resources.service.js';
import { TimetableService } from './timetable.service.js';

@Module({
  controllers: [TimetableController],
  providers: [TimetableService, TimetableQueryService, TimetableResourcesService],
  exports: [TimetableService],
})
export class TimetableModule {}
