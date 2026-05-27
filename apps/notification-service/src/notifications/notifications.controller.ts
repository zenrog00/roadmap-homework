import { Controller, Post } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { User } from '@app/auth/decorators';

@Controller('/notifications')
export class NotificationsController {
  constructor(private readonly notificationsGateway: NotificationsGateway) {}

  @Post('test')
  testNotification(@User('id') userId: string) {
    this.notificationsGateway.testNotification(userId);
  }
}
