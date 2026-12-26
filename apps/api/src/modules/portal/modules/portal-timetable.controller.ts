import { Controller, Get, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { TimetableService } from '../../timetable/timetable.service.js';
import {
  CurrentStudent,
  RequirePortalModule,
  type StudentSessionContext,
} from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';

@Public()
@UseGuards(StudentSessionGuard)
@Controller('portal/timetable')
export class PortalTimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @RequirePortalModule('timetable')
  @Get()
  myClassSchedule(@CurrentStudent() student: StudentSessionContext) {
    return this.timetable.portalStudentSchedule(
      student.schoolId,
      student.studentId,
    );
  }
}
