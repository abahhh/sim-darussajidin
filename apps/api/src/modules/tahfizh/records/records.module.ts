import { Module } from '@nestjs/common';
import { TahfizhRecordsController } from './records.controller.js';
import { TahfizhRecordsService } from './records.service.js';

@Module({ controllers: [TahfizhRecordsController], providers: [TahfizhRecordsService] })
export class TahfizhRecordsModule {}
