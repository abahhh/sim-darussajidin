import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';
import { IMAGE_URL_OR_WEBP_RE } from './website-content-items.dto.js';

export class WebsiteTestimonialItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  role?: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  quote!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @Matches(IMAGE_URL_OR_WEBP_RE, {
    message: 'URL foto testimoni harus diawali http://, https://, atau hasil unggahan',
  })
  @MaxLength(350_000)
  photoUrl?: string | null;
}

export class WebsiteFaqItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  question!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  answer!: string;
}

export class WebsiteAlumniItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(16)
  graduationYear?: string;

  @IsOptional()
  @IsIn(['WORKING', 'STUDYING', 'ENTREPRENEUR', 'SEEKING', 'OTHER'])
  activity?: 'WORKING' | 'STUDYING' | 'ENTREPRENEUR' | 'SEEKING' | 'OTHER';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  institution?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  position?: string;
}
