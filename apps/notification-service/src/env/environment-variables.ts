import { IsNumber, Min, Max, IsOptional } from 'class-validator';
import { SharedEnvironmentVariables } from '@app/env';

export class EnvironmentVariables extends SharedEnvironmentVariables {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(65535)
  NOTIFICATION_SERVICE_APP_PORT?: number;
}
