import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';
import { YMD_RE } from '../../../../common/utils/dates.js';

export class CreateHolidayDto {
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal selesai harus berformat YYYY-MM-DD' })
  endDate?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama hari libur wajib diisi' })
  @MaxLength(120)
  name!: string;
}

export class ListHolidaysQueryDto {
  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  to?: string;
}

export class UpdateHolidayDto {
  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama hari libur wajib diisi' })
  @MaxLength(120)
  name?: string;
}

export class GenerateIndonesiaHolidaysDto {
  @IsInt({ message: 'Tahun harus berupa angka bulat' })
  @Min(2020)
  @Max(2100)
  year!: number;

  @IsOptional()
  @IsBoolean()
  includeCutiBersama?: boolean;
}

export class UpdateHolidayRangeDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(90)
  @IsUUID(undefined, { each: true })
  ids!: string[];

  @Matches(YMD_RE, { message: 'Tanggal mulai harus berformat YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal selesai harus berformat YYYY-MM-DD' })
  endDate?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama hari libur wajib diisi' })
  @MaxLength(120)
  name!: string;
}

export class BulkDeleteHolidaysDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(90)
  @IsUUID(undefined, { each: true })
  ids!: string[];
}
