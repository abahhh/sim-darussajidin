import { IsBoolean, IsIn, IsISO8601, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination.js';
import { ACTIONS, STATUSES, TYPES, type PermitAction, type PermitStatus, type PermitType } from './permit-rules.js';
export class PortalPermitDto {
  @IsIn(TYPES) type!: PermitType;
  @IsString() @MinLength(1) @MaxLength(1000) reason!: string;
  @IsOptional() @IsString() @MaxLength(300) destination?: string;
  @IsOptional() @IsBoolean() offCampus?: boolean;
  @IsISO8601({ strict: true }) @Matches(/T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/) startDate!: string;
  @IsISO8601({ strict: true }) @Matches(/T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/) endDate!: string;
}
export class CreatePermitDto extends PortalPermitDto {
  @IsUUID() studentId!: string;
}
export class PermitQueryDto extends PaginationQueryDto {
  @IsOptional() @IsIn(STATUSES) status?: PermitStatus;
  @IsOptional() @IsIn(TYPES) type?: PermitType;
  @IsOptional() @IsUUID() studentId?: string;
  @IsOptional() @IsIn(['outside','overdue','history']) view?: 'outside' | 'overdue' | 'history';
  @IsOptional() @IsString() @MaxLength(30) code?: string;
}
export class PermitActionDto {
  @IsIn(ACTIONS) action!: PermitAction;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
