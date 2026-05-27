import { JwtAuthModule } from '@app/auth/jwt';
import { Module } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';

@Module({ imports: [JwtAuthModule], providers: [NotificationsGateway] })
export class NotificationsModule {}
