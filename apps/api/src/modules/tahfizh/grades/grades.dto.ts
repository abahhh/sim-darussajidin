import { IsInt, IsISO8601, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
export class GradeQueryDto {
  @IsUUID() termId!: string;
  @IsUUID() halaqahId!: string;
  @IsUUID() studentId!: string;
}
export class SaveGradeDto {
  @IsUUID() termId!: string;
  @IsUUID() halaqahId!: string;
  @IsInt() @Min(0) @Max(100) tajwid!: number;
  @IsInt() @Min(0) @Max(100) akhlak!: number;
  @IsInt() @Min(0) @Max(100) adab!: number;
  @IsInt() @Min(0) @Max(100) seriousness!: number;
  @IsOptional() @IsString() @MaxLength(2000) note?: string;
  @ValidateIf((_o,v) => v !== null) @IsISO8601() previousVersion!: string | null;
}

export class ReportQueryDto {
  @IsUUID() termId!: string;
}

export class ReportVersionDto {
  @IsISO8601() previousVersion!: string;
}
export class PublishReportDto extends ReportVersionDto {
  @IsString() @MinLength(1) @MaxLength(160) schoolName!: string;
  @IsString() @MaxLength(160) place!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @IsString() @MaxLength(160) coordinator!: string;
}
