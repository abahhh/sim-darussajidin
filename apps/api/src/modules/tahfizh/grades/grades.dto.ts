import { IsInt, IsISO8601, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateIf } from 'class-validator';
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
