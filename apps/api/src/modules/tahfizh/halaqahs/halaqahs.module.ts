import { Module } from '@nestjs/common';
import { TahfizhHalaqahsController } from './halaqahs.controller.js';
import { TahfizhHalaqahsService } from './halaqahs.service.js';

@Module({ controllers: [TahfizhHalaqahsController], providers: [TahfizhHalaqahsService] })
export class TahfizhHalaqahsModule {}
