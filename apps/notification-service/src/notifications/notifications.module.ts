import { JwtAuthModule } from '@app/auth/jwt';
import { Module } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [JwtAuthModule],
  controllers: [NotificationsController],
  providers: [NotificationsGateway],
})
export class NotificationsModule {}
