import { IsNotEmpty, IsNumber, IsUrl, Max, Min } from 'class-validator';
import { StringValue } from 'ms';

export class SharedEnvironmentVariables {
  @IsNotEmpty()
  JWT_SECRET: string;

  ACCESS_TOKEN_EXPIRES_IN: StringValue = '300m';
  REFRESH_TOKEN_EXPIRES_IN: StringValue = '30d';
  MAX_USER_SESSIONS = 5;

  @IsNotEmpty()
  @IsUrl({ require_tld: false })
  KAFKA_HOST: string;

  @IsNumber()
  @Min(0)
  @Max(65535)
  KAFKA_PORT: number;
}
