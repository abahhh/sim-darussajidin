import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';

export const KINDS = ['TAHSIN', 'ZIYADAH', 'MUROJAAH_BAID', 'MUROJAAH_QARIB'] as const;
export const GRADES = ['JAYYID', 'MUMTAZ'] as const;
export type Kind = (typeof KINDS)[number];
export type Grade = (typeof GRADES)[number];

export class RecordsQueryDto extends PaginationQueryDto {
  @IsOptional() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month?: string;
  @IsOptional() @IsUUID() studentId?: string;
}

export class CreateRecordDto {
  @IsUUID() studentId!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @IsIn(KINDS) kind!: Kind;
  @IsIn(GRADES) grade!: Grade;
  @IsOptional() @IsString() @MaxLength(40) volume?: string;
  @IsOptional() @IsInt() @Min(1) @Max(1000) pageFrom?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1000) pageTo?: number;
  @IsOptional() @IsInt() @Min(1) @Max(4) blockFrom?: number;
  @IsOptional() @IsInt() @Min(1) @Max(4) blockTo?: number;
  @IsOptional() @IsString() @MaxLength(100) surah?: string;
  @IsOptional() @IsInt() @Min(1) @Max(286) ayahFrom?: number;
  @IsOptional() @IsInt() @Min(1) @Max(286) ayahTo?: number;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
export class VoidRecordDto {
  @IsString() @MinLength(1) @MaxLength(500) reason!: string;
}
