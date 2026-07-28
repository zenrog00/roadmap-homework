import { Injectable, Logger } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationPayload } from '../utils/types';
import { NotificationError } from './errors/notification.error';
import { getErrorMessage } from '@app/utils';

export type NotificationDeliveryResult = 'published' | 'retryable';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly notificationsGateway: NotificationsGateway) {}

  async sendNotification(
    payload: NotificationPayload,
    requireAck = false,
  ): Promise<NotificationDeliveryResult> {
    try {
      await this.notificationsGateway.send(payload, requireAck);
      this.logger.log(
        `Notification sent notificationId=${payload.notificationId} userId=${payload.userId} notificationType=${payload.notificationType} eventType=${payload.eventType}`,
      );
      return 'published';
    } catch (error) {
      if (NotificationError.isRetryableDeliveryError(error)) {
        this.logger.warn(
          `Retryable notification delivery failure notificationId=${payload.notificationId} userId=${payload.userId} error=${getErrorMessage(error)}`,
        );
        return 'retryable';
      }

      this.logger.warn(
        `Non-retryable notification delivery failure notificationId=${payload.notificationId} userId=${payload.userId} error=${getErrorMessage(error)}`,
      );
      throw error;
    }
  }
}
