import {
  IsNotEmpty,
  IsUrl,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
} from 'class-validator';
import { SharedEnvironmentVariables } from '@app/env';

export class EnvironmentVariables extends SharedEnvironmentVariables {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(65535)
  USER_SERVICE_APP_PORT?: number;

  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  POSTGRES_HOST: string;

  @IsNumber()
  @Min(0)
  @Max(65535)
  POSTGRES_PORT: number;

  @IsString()
  @IsNotEmpty()
  POSTGRES_USER: string;

  @IsString()
  @IsNotEmpty()
  POSTGRES_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  POSTGRES_DB: string;

  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  MINIO_HOST: string;

  @IsNumber()
  @Min(0)
  @Max(65535)
  MINIO_PORT: number;

  @IsString()
  @IsNotEmpty()
  MINIO_ROOT_USER: string;

  @IsString()
  @IsNotEmpty()
  MINIO_ROOT_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  MINIO_USERS_AVATARS_BUCKET: string;

  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  REDIS_HOST: string;

  @IsNumber()
  @Min(0)
  @Max(65535)
  REDIS_PORT: number;

  @IsString()
  @IsNotEmpty()
  REDIS_PASSWORD: string;
}
