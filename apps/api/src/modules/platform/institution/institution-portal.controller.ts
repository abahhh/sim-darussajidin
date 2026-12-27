import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import {
  InstitutionPortalService,
  MAX_INSTITUTION_MEDIA_BYTES,
  type InstitutionMediaListResponse,
} from './institution-portal.service.js';
import {
  UpdateInstitutionPortalDto,
  type InstitutionPortalAdminView,
  type InstitutionPortalSettings,
} from './institution-portal.types.js';

@SessionOnly()
@UseGuards(PlatformAdminGuard)
@Controller('platform/institution')
export class InstitutionPortalController {
  constructor(private readonly service: InstitutionPortalService) {}

  @Get()
  get(): Promise<InstitutionPortalAdminView> {
    return this.service.getAdminView();
  }

  @Put()
  update(@Body() dto: UpdateInstitutionPortalDto): Promise<InstitutionPortalSettings> {
    return this.service.updateSettings(dto);
  }

  @Get('media')
  listMedia(): Promise<InstitutionMediaListResponse> {
    return this.service.listMedia();
  }

  @Post('media')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_INSTITUTION_MEDIA_BYTES } }))
  uploadMedia(@UploadedFile() file?: { buffer: Buffer; size: number }): Promise<{ url: string }> {
    return this.service.uploadMedia(file);
  }

  @Delete('media/:filename')
  deleteMedia(@Param('filename') filename: string): Promise<{ ok: boolean }> {
    return this.service.deleteMedia(filename);
  }
}
