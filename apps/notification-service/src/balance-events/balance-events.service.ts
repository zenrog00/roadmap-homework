import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import {
  BALANCE_EVENTS_OUTBOX_STATUS,
  BalanceEventPayload,
  BalanceEventType,
} from '@app/balance/events/types';
import { BalanceNotificationFactories } from './balance-events-notification-factories';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BalanceNotification, BalanceNotificationDocument } from './schemas';
import { NotificationPayload } from '../utils/types';
import { NotificationError } from '../notifications/errors/notification.error';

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

    const results = await Promise.allSettled(
      notifications.map((notification) =>
        this.processSingleNotification(notification, eventPayload),
      ),
    );

    const fatalFailures = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    if (fatalFailures.length) {
      const fatalReasons: unknown[] = [];

      for (const failure of fatalFailures) {
        fatalReasons.push(failure.reason);
      }

      throw new AggregateError(
        fatalReasons,
        'Multiple notification processing failures',
      );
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

  private async claimPendingNotification(notificationId: string) {
    const claimResult = await this.balanceNotificationModel.updateOne(
      {
        notificationId,
        status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
      },
      {
        $set: {
          status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
          lockedAt: new Date(),
        },
      },
    );

    return claimResult.modifiedCount > 0;
  }

  private async markNotificationPublished(notificationId: string) {
    await this.balanceNotificationModel.updateOne(
      {
        notificationId,
        status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
      },
      {
        $set: {
          status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHED,
          publishedAt: new Date(),
          lockedAt: null,
        },
      },
    );
  }

  private async markNotificationPublishFailed(notificationId: string) {
    await this.balanceNotificationModel.updateOne(
      {
        notificationId,
        status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
      },
      {
        $set: {
          status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
          lockedAt: null,
        },
        $inc: { attempts: 1 },
      },
    );
  }

  private async processSingleNotification(
    notification: NotificationPayload,
    eventPayload: BalanceEventPayload,
  ) {
    await this.saveNotificationDocument(notification, eventPayload);

    const isClaimed = await this.claimPendingNotification(
      notification.notificationId,
    );

    // notification can already be in publishing/published status because of
    // retries or parallel consumers, so only the claimer should send it
    if (!isClaimed) {
      return;
    }

    try {
      await this.notificationsService.sendNotification(notification, true);
      await this.markNotificationPublished(notification.notificationId);
    } catch (error) {
      await this.markNotificationPublishFailed(notification.notificationId);

      if (NotificationError.isRetryableDeliveryError(error)) {
        return;
      }

      throw error;
    }
  }
}
