import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class GetTimetableWorkspaceDto {
  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  termId?: string;
}

export class UpdateTimetablePlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIn(['MON_FRI', 'MON_SAT', 'SAT_THU'])
  dayPattern?: 'MON_FRI' | 'MON_SAT' | 'SAT_THU';

  @IsOptional()
  @IsArray()
  daysConfigJson?: unknown[];

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  startTime?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(120)
  periodDuration?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(60)
  breakDuration?: number;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(15, { each: true })
  breakAfterPeriods?: number[];

  @IsOptional()
  @IsObject()
  rulesJson?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  schoolBlocksJson?: unknown[];

  @IsOptional()
  @IsObject()
  teacherTimeOffJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  teacherMaxPeriodsJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  teacherCodesJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  subjectColorsJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  classroomCampusJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  signatureJson?: Record<string, unknown>;
}

export class SetTimetableStatusDto {
  @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status!: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export class CreateTimetableCampusDto {
  @IsString()
  @MaxLength(16)
  code!: string;

  @IsString()
  @MaxLength(80)
  name!: string;
}

export class UpdateTimetableCampusDto {
  @IsOptional()
  @IsString()
  @MaxLength(16)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

export class CreateTimetableRoomDto {
  @IsString()
  @MaxLength(16)
  code!: string;

  @IsString()
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsUUID()
  campusId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  notes?: string | null;
}

export class UpdateTimetableRoomDto {
  @IsOptional()
  @IsString()
  @MaxLength(16)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsUUID()
  campusId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  notes?: string | null;
}

export class CreateTimetableLessonDto {
  @IsUUID()
  teacherId!: string;

  @IsUUID()
  subjectId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsUUID(undefined, { each: true })
  classroomIds!: string[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  count!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  length!: number;

  @IsOptional()
  @IsUUID()
  roomId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  movingGroup?: string | null;

  @IsOptional()
  @IsIn(['ALL', 'ODD', 'EVEN'])
  weekType?: 'ALL' | 'ODD' | 'EVEN';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  fixedDay?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(16)
  fixedPeriod?: number | null;
}

export class UpdateTimetableLessonDto {
  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsUUID(undefined, { each: true })
  classroomIds?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  count?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  length?: number;

  @IsOptional()
  @IsUUID()
  roomId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  movingGroup?: string | null;

  @IsOptional()
  @IsIn(['ALL', 'ODD', 'EVEN'])
  weekType?: 'ALL' | 'ODD' | 'EVEN';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  fixedDay?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(16)
  fixedPeriod?: number | null;
}

export class SyncTimetableLessonsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  defaultCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  defaultLength?: number;
}

export class TimetableSlotInputDto {
  @IsUUID()
  lessonId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  cardIndex!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  day!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(16)
  startPeriod!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(6)
  length!: number;

  @IsOptional()
  @IsUUID()
  roomId?: string | null;

  @IsOptional()
  @IsBoolean()
  locked?: boolean;
}

export class SaveTimetableSlotsDto {
  @IsArray()
  @ArrayMaxSize(3000)
  @ValidateNested({ each: true })
  @Type(() => TimetableSlotInputDto)
  slots!: TimetableSlotInputDto[];
}
