import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvironmentVariables } from './env/environment-variables';
import { validateEnv } from '@app/env';
import { NotificationsModule } from './notifications';
import { AuthCoreModule } from '@app/auth';
import { BalanceEventsModule } from './balance-events';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => validateEnv(config, EnvironmentVariables),
    }),
    AuthCoreModule,
    NotificationsModule,
    BalanceEventsModule,
  ],
})
export class AppModule {}
