import { Module } from '@nestjs/common';
import { PerizinanController } from './perizinan.controller.js';
import { PerizinanService } from './perizinan.service.js';
@Module({ controllers: [PerizinanController], providers: [PerizinanService], exports: [PerizinanService] })
export class PerizinanModule {}
