import { Module } from '@nestjs/common';
import { TahfizhRecordsModule } from './records/records.module.js';

import { TahfizhHalaqahsModule } from './halaqahs/halaqahs.module.js';
import { TahfizhRecapsModule } from './recaps/recaps.module.js';

import { TahfizhExamsModule } from './exams/exams.module.js';

import { TahfizhGradesModule } from './grades/grades.module.js';

@Module({ imports: [TahfizhRecordsModule, TahfizhHalaqahsModule, TahfizhRecapsModule, TahfizhExamsModule, TahfizhGradesModule] })
export class TahfizhModule {}
