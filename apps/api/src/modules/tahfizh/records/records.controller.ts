import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateRecordDto, RecordsQueryDto, VoidRecordDto } from './dto/records.dto.js';
import { TahfizhRecordsService } from './records.service.js';

@RequireModule('tahfizh')
@Controller('tahfizh')
export class TahfizhRecordsController {
  constructor(private readonly records: TahfizhRecordsService) {}
  @RequirePermission('tahfizh.record.read')
  @Get('options')
  options(@CurrentAccess() access: Access) { return this.records.options(access); }

  @RequirePermission('tahfizh.record.read')
  @Get('records')
  list(@CurrentAccess() access: Access, @Query() query: RecordsQueryDto) {
    return this.records.list(access, query);
  }

  @RequirePermission('tahfizh.record.create')
  @Post('records')
  create(@CurrentAccess() access: Access, @Body() dto: CreateRecordDto) {
    return this.records.create(access, dto);
  }

  @RequirePermission('tahfizh.record.void')
  @Post('records/:id/void')
  void(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: VoidRecordDto) {
    return this.records.void(access, id, dto.reason);
  }
}
