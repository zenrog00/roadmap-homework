import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvironmentVariables } from './env';
import { validateEnv } from '@app/env';
import { NotificationsModule } from './notifications';
import { AuthCoreModule } from '@app/auth';
import { BalanceEventsModule } from './balance-events';
import { MongooseModule } from '@nestjs/mongoose';
import { MongooseConfigService } from './database/mongoose-config.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => validateEnv(config, EnvironmentVariables),
    }),
    MongooseModule.forRootAsync({
      useClass: MongooseConfigService,
    }),
    ScheduleModule.forRoot(),
    AuthCoreModule,
    NotificationsModule,
    BalanceEventsModule,
  ],
})
export class AppModule {}
