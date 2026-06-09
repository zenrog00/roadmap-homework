import { Injectable } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationPayload } from '../utils/types';

@Injectable()
export class NotificationsService {
  constructor(private readonly notificationsGateway: NotificationsGateway) {}

  async sendNotification(payload: NotificationPayload, requireAck = false) {
    await this.notificationsGateway.send(payload, requireAck);
  }
}
