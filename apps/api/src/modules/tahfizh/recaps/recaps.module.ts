import { Module } from '@nestjs/common';
import { TahfizhRecapsController } from './recaps.controller.js';
import { TahfizhRecapsService } from './recaps.service.js';
@Module({ controllers: [TahfizhRecapsController], providers: [TahfizhRecapsService] })
export class TahfizhRecapsModule {}
