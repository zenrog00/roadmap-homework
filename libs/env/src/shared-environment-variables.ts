import { IsNotEmpty } from 'class-validator';

export class SharedEnvironmentVariables {
  @IsNotEmpty()
  JWT_SECRET: string;
}
