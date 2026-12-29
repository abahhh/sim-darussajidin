import { Body, Controller, Get, Header, Post, Query, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { PerizinanService } from '../../perizinan/perizinan.service.js';
import { PermitQueryDto, PortalPermitDto } from '../../perizinan/perizinan.dto.js';
import { CurrentStudent, RequirePortalModule, type StudentSessionContext } from '../auth/portal-session.js';
import { StudentSessionGuard } from '../auth/student-session.guard.js';
@Public()
@UseGuards(StudentSessionGuard)
@RequirePortalModule('perizinan')
@Controller('portal/perizinan')
export class PortalPerizinanController {
  constructor(private readonly service: PerizinanService) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@CurrentStudent() ctx: StudentSessionContext, @Query() q: PermitQueryDto) {
    return this.service.portalList(ctx.schoolId, ctx.studentId, q);
  }
  @Post()
  create(@CurrentStudent() ctx: StudentSessionContext, @Body() dto: PortalPermitDto) {
    return this.service.portalCreate(ctx.schoolId, ctx.studentId, ctx.studentAccountId, dto);
  }
}
