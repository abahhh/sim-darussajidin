import { Module } from '@nestjs/common';
import { TahfizhGradesController } from './grades.controller.js';
import { TahfizhGradesService } from './grades.service.js';
@Module({ controllers: [TahfizhGradesController], providers: [TahfizhGradesService] })
export class TahfizhGradesModule {}
