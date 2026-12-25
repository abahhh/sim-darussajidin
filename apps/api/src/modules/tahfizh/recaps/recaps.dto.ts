import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';
export class RecapMonthDto {
  @IsOptional() @Matches(/^20\d\d-(0[1-9]|1[0-2])$/) month?: string;
}
export class RecapQueryDto extends RecapMonthDto {
  @IsUUID() halaqahId!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(6) week!: number;
}
export class RecapTargetDto {
  @IsUUID() halaqahId!: string;
  @Matches(/^20\d\d-(0[1-9]|1[0-2])$/) month!: string;
  @IsInt() @Min(0) @Max(2400) initialBlocks!: number;
  @IsInt() @Min(0) @Max(2400) targetBlocks!: number;
}
export class SaveRecapDto extends RecapQueryDto {
  @IsOptional() @IsInt() @Min(0) @Max(2400) initialBlocks?: number;
  @IsOptional() @IsInt() @Min(0) @Max(2400) targetBlocks?: number;
  @IsInt() @Min(0) @Max(1000) present!: number;
  @IsInt() @Min(0) @Max(1000) absent!: number;
  @IsInt() @Min(0) @Max(1000) baid!: number;
  @IsInt() @Min(0) @Max(1000) qarib!: number;
  @IsInt() @Min(0) @Max(1000) ziyadah!: number;
  @IsInt() @Min(0) @Max(2400) achievedBlocks!: number;
}
