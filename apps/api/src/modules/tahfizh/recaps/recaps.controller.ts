import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { RecapMonthDto, RecapQueryDto, RecapTargetDto, SaveRecapDto } from './recaps.dto.js';
import { TahfizhRecapsService } from './recaps.service.js';

@Controller('tahfizh/recaps')
@RequireModule('tahfizh')
export class TahfizhRecapsController {
  constructor(private readonly service: TahfizhRecapsService) {}
  @Get('options')
  @RequirePermission('tahfizh.recap.read')
  options(@CurrentAccess() access: Access, @Query() query: RecapMonthDto) { return this.service.options(access, query.month); }
  @Get('dashboard')
  @RequirePermission('tahfizh.recap.read')
  dashboard(@CurrentAccess() access: Access, @Query() query: RecapMonthDto) { return this.service.dashboard(access, query.month); }
  @Get()
  @RequirePermission('tahfizh.recap.read')
  list(@CurrentAccess() access: Access, @Query() query: RecapQueryDto) { return this.service.list(access, query); }
  @Put(':studentId/target')
  @RequirePermission('tahfizh.recap.manage')
  target(@CurrentAccess() access: Access, @UuidParam('studentId') studentId: string, @Body() dto: RecapTargetDto) { return this.service.target(access, studentId, dto); }
  @Put(':studentId')
  @RequirePermission('tahfizh.recap.manage')
  save(@CurrentAccess() access: Access, @UuidParam('studentId') studentId: string, @Body() dto: SaveRecapDto) { return this.service.save(access, studentId, dto); }
}
