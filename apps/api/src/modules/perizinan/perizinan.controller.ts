import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../access/permissions/access.js';
import { CreatePermitDto, PermitActionDto, PermitQueryDto } from './perizinan.dto.js';
import { PerizinanService } from './perizinan.service.js';
@RequireModule('perizinan')
@RequirePermission('perizinan.permit.read')
@Controller('perizinan')
export class PerizinanController {
  constructor(private readonly service: PerizinanService) {}
  @Get('options') options(@CurrentAccess() a: Access) { return this.service.options(a); }
  @Get('summary') summary(@CurrentAccess() a: Access) { return this.service.summary(a); }
  @Get() list(@CurrentAccess() a: Access, @Query() q: PermitQueryDto) { return this.service.list(a, q); }
  @RequirePermission('perizinan.permit.create')
  @RequirePermission('perizinan.permit.read')
  @Post() create(@CurrentAccess() a: Access, @Body() dto: CreatePermitDto) { return this.service.create(a, dto); }
  @Post(':id/action') transition(@CurrentAccess() a: Access, @UuidParam() id: string, @Body() dto: PermitActionDto) { return this.service.transition(a, id, dto); }
}
