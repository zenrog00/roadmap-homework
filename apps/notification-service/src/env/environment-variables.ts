import {
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsNotEmpty,
  IsUrl,
  IsString,
} from 'class-validator';
import { SharedEnvironmentVariables } from '@app/env';

export class EnvironmentVariables extends SharedEnvironmentVariables {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(65535)
  NOTIFICATION_SERVICE_APP_PORT?: number;

  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  MONGO_HOST: string;

  @IsNumber()
  @Min(0)
  @Max(65535)
  MONGO_PORT: number;

  @IsString()
  @IsNotEmpty()
  MONGO_ROOT_USERNAME: string;

  @IsString()
  @IsNotEmpty()
  MONGO_ROOT_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  MONGO_DB_NAME: string;
}
