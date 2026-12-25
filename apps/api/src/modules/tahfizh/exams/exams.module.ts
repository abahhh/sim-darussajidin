import { Module } from '@nestjs/common';
import { TahfizhExamsController } from './exams.controller.js';
import { TahfizhExamsService } from './exams.service.js';
@Module({ controllers: [TahfizhExamsController], providers: [TahfizhExamsService] })
export class TahfizhExamsModule {}
