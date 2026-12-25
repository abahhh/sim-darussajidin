import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { ExamQueryDto, SaveExamDto } from './exams.dto.js';
import { TahfizhExamsService } from './exams.service.js';

@Controller('tahfizh/exams')
@RequireModule('tahfizh')
export class TahfizhExamsController {
  constructor(private readonly service: TahfizhExamsService) {}
  @Get('options')
  @RequirePermission('tahfizh.exam.read')
  options(@CurrentAccess() access: Access) { return this.service.options(access); }
  @Get()
  @RequirePermission('tahfizh.exam.read')
  read(@CurrentAccess() access: Access, @Query() query: ExamQueryDto) { return this.service.read(access, query); }
  @Put(':studentId')
  @RequirePermission('tahfizh.exam.manage')
  save(@CurrentAccess() access: Access, @UuidParam('studentId') studentId: string, @Body() dto: SaveExamDto) {
    return this.service.save(access, studentId, dto);
  }
}
