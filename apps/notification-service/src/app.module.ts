import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvironmentVariables } from './env/environment-variables';
import { validateEnv } from '@app/env';
import { NotificationsModule } from './notifications';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => validateEnv(config, EnvironmentVariables),
    }),
    NotificationsModule,
  ],
})
export class AppModule {}
