import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import {
  BalanceEventPayload,
  BalanceEventType,
} from '@app/balance/events/types';
import { BalanceNotificationFactories } from './balance-events-notification-factories';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BalanceNotification, BalanceNotificationDocument } from './schemas';
import { NotificationPayload } from '../utils/types';

@Injectable()
export class BalanceEventsService {
  constructor(
    private readonly notificationsService: NotificationsService,
    @InjectModel(BalanceNotification.name)
    private readonly balanceNotificationModel: Model<BalanceNotificationDocument>,
  ) {}

  async sendBalanceEventNotification(eventPayload: BalanceEventPayload) {
    this.validateSupportedEventType(eventPayload.eventType);

    const notificationPayload =
      this.createBalanceNotificationPayload(eventPayload);
    const notifications = Array.isArray(notificationPayload)
      ? notificationPayload
      : [notificationPayload];

    for (const notification of notifications) {
      await this.saveNotificationDocument(notification, eventPayload);
      this.notificationsService.sendNotification(notification);
    }
  }

  createBalanceNotificationPayload(eventPayload: BalanceEventPayload) {
    switch (eventPayload.eventType) {
      case 'transfer.success':
        return BalanceNotificationFactories[eventPayload.eventType](
          eventPayload,
        );
    }
  }

  // TODO
  // make global event type factory for producer and consumer payload
  // so there would be guarantee that both producer and consumer exist for event type
  private validateSupportedEventType(eventType: BalanceEventType) {
    if (!(eventType in BalanceNotificationFactories)) {
      throw new InternalServerErrorException(
        `Notifications for ${eventType} events are not supported yet!`,
      );
    }
  }

  private async saveNotificationDocument(
    notification: NotificationPayload,
    eventPayload: BalanceEventPayload,
  ) {
    // using updateOne with upsert to have idempotency with nofificationId key
    await this.balanceNotificationModel.updateOne(
      { notificationId: notification.notificationId },
      {
        $setOnInsert: {
          notificationId: notification.notificationId,
          userId: notification.userId,
          payload: eventPayload,
        },
      },
      { upsert: true },
    );
  }
}
