import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsObject, IsUUID, Max, Min, ValidateIf, ValidateNested } from 'class-validator';

export class ExamQueryDto {
  @IsUUID() halaqahId!: string;
  @IsUUID() studentId!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(30) juz!: number;
}
export class ExamPageDto {
  @IsInt() @Min(2) @Max(601) page!: number;
  @IsInt() @Min(0) @Max(100) score!: number;
  @ValidateIf((_object, value) => value !== null)
  @IsInt() @Min(0) @Max(100) previousScore!: number | null;
}
export class SaveExamDto {
  @IsUUID() halaqahId!: string;
  @IsInt() @Min(1) @Max(30) juz!: number;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20)
  @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => ExamPageDto) scores!: ExamPageDto[];
}
