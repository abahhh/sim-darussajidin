import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { GradeQueryDto, SaveGradeDto, ReportQueryDto } from './grades.dto.js';
import { TahfizhGradesService } from './grades.service.js';

@Controller('tahfizh/grades')
@RequireModule('tahfizh')
export class TahfizhGradesController {
  constructor(private readonly service: TahfizhGradesService) {}
  @Get('options')
  @RequirePermission('tahfizh.grade.read')
  options(@CurrentAccess() access: Access) { return this.service.options(access); }
  @Get('reports')
  @RequirePermission('tahfizh.grade.read')
  reports(@CurrentAccess() access: Access, @Query() query: ReportQueryDto) { return this.service.reports(access, query.termId); }
  @Get('reports/:id')
  @RequirePermission('tahfizh.grade.read')
  report(@CurrentAccess() access: Access, @UuidParam('id') id: string) { return this.service.report(access, id); }
  @Get()
  @RequirePermission('tahfizh.grade.read')
  read(@CurrentAccess() access: Access, @Query() query: GradeQueryDto) { return this.service.read(access, query); }
  @Put(':studentId')
  @RequirePermission('tahfizh.grade.manage')
  save(@CurrentAccess() access: Access, @UuidParam('studentId') studentId: string, @Body() dto: SaveGradeDto) {
    return this.service.save(access, studentId, dto);
  }
}
