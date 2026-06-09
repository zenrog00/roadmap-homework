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

@Injectable()
export class BalanceEventsService {
  constructor(
    private readonly notificationsService: NotificationsService,
    @InjectModel(BalanceNotification.name)
    private readonly balanceNotificationModel: Model<BalanceNotificationDocument>,
  ) {}

  sendBalanceEventNotification(eventPayload: BalanceEventPayload) {
    this.validateSupportedEventType(eventPayload.eventType);

    const notificationPayload =
      this.createBalanceNotificationPayload(eventPayload);

    if (Array.isArray(notificationPayload)) {
      return notificationPayload.forEach((notification) =>
        this.notificationsService.sendNotification(notification),
      );
    }

    this.notificationsService.sendNotification(notificationPayload);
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
    void this.balanceNotificationModel;

    if (!(eventType in BalanceNotificationFactories)) {
      throw new InternalServerErrorException(
        `Notifications for ${eventType} events are not supported yet!`,
      );
    }
  }
}
