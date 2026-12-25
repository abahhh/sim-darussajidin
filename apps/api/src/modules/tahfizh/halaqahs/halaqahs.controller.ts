import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { PaginationQueryDto } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { SaveHalaqahDto } from './dto/halaqahs.dto.js';
import { TahfizhHalaqahsService } from './halaqahs.service.js';

@RequireModule('tahfizh')
@Controller('tahfizh/halaqahs')
export class TahfizhHalaqahsController {
  constructor(private readonly service: TahfizhHalaqahsService) {}

  @RequirePermission('tahfizh.halaqah.read')
  @Get()
  list(@CurrentAccess() access: Access, @Query() query: PaginationQueryDto) {
    return this.service.list(access, query);
  }

  @RequirePermission('tahfizh.halaqah.manage')
  @Get('options')
  options(@CurrentAccess() access: Access) {
    return this.service.options(access);
  }

  @RequirePermission('tahfizh.halaqah.manage')
  @Post()
  create(@CurrentAccess() access: Access, @Body() dto: SaveHalaqahDto) {
    return this.service.save(access, dto);
  }

  @RequirePermission('tahfizh.halaqah.manage')
  @Put(':id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: SaveHalaqahDto) {
    return this.service.save(access, dto, id);
  }
}
