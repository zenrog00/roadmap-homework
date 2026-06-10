import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import {
  BalanceEventPayload,
  BalanceEventType,
} from '@app/balance/events/types';
import { BalanceNotificationFactories } from './balance-events-notification-factories';
import { NotificationError } from '../notifications/errors/notification.error';
import { Cron } from '@nestjs/schedule';
import {
  BALANCE_NOTIFICATIONS_DELIVERY_CRON_PATTERN,
  BALANCE_NOTIFICATIONS_STALE_LOCK_RELEASE_CRON_PATTERN,
} from './balance-events.constants';
import {
  BalanceNotificationsRepository,
  ClaimedBalanceNotification,
} from './balance-notifications.repository';

@Injectable()
export class BalanceEventsService {
  private readonly logger = new Logger(BalanceEventsService.name);
  private readonly batchSize = 100;
  private readonly staleLockTimeoutMs = 60 * 1000;
  private isPublishingRunning = false;

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly balanceNotificationsRepository: BalanceNotificationsRepository,
  ) {}

  async sendBalanceEventNotification(eventPayload: BalanceEventPayload) {
    this.validateSupportedEventType(eventPayload.eventType);

    const notificationPayload =
      this.createBalanceNotificationPayload(eventPayload);
    const notifications = Array.isArray(notificationPayload)
      ? notificationPayload
      : [notificationPayload];

    await Promise.all(
      notifications.map((notification) =>
        this.balanceNotificationsRepository.upsertNotification(
          notification,
          eventPayload,
        ),
      ),
    );
  }

  @Cron(BALANCE_NOTIFICATIONS_DELIVERY_CRON_PATTERN, {
    timeZone: 'Europe/Moscow',
  })
  private async processPendingNotifications() {
    if (this.isPublishingRunning) {
      this.logger.warn(
        'Balance notifications delivery worker is still running; skipping this tick',
      );
      return;
    }

    this.isPublishingRunning = true;

    let processed = 0;
    let published = 0;
    let failed = 0;

    try {
      while (true) {
        const notificationsBatch =
          await this.balanceNotificationsRepository.claimPendingBatch(
            this.batchSize,
          );

        if (!notificationsBatch.length) {
          break;
        }

        const deliveryResults = await Promise.allSettled(
          notificationsBatch.map((notification) =>
            this.deliverClaimedNotification(notification),
          ),
        );

        processed += notificationsBatch.length;

        for (const result of deliveryResults) {
          if (result.status === 'fulfilled') {
            ++published;
          } else {
            ++failed;
          }
        }

        if (notificationsBatch.length < this.batchSize) {
          break;
        }
      }
    } finally {
      this.isPublishingRunning = false;
    }

    if (processed || failed) {
      this.logger.log(`Balance notifications delivery job finished
      processed: ${processed}
      published: ${published}
      failed: ${failed}`);
    }
  }

  @Cron(BALANCE_NOTIFICATIONS_STALE_LOCK_RELEASE_CRON_PATTERN, {
    timeZone: 'Europe/Moscow',
  })
  private async releaseStalePublishingLocks() {
    const lockedBefore = new Date(Date.now() - this.staleLockTimeoutMs);
    const releaseResult =
      await this.balanceNotificationsRepository.releaseStalePublishingLocks(
        lockedBefore,
      );

    if (releaseResult > 0) {
      this.logger.warn(
        `Released stale notification publishing locks: ${releaseResult}`,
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

  private async deliverClaimedNotification(
    notification: ClaimedBalanceNotification,
  ) {
    const payload = this.getNotificationPayloadById(
      notification.payload,
      notification.notificationId,
    );

    if (!payload) {
      await this.balanceNotificationsRepository.markPublishFailed(
        notification.notificationId,
      );
      throw new InternalServerErrorException(
        `Notification payload not found for notificationId=${notification.notificationId}`,
      );
    }

    try {
      await this.notificationsService.sendNotification(payload, true);
      await this.balanceNotificationsRepository.markPublished(
        notification.notificationId,
      );
    } catch (error) {
      await this.balanceNotificationsRepository.markPublishFailed(
        notification.notificationId,
      );

      if (NotificationError.isRetryableDeliveryError(error)) {
        return;
      }

      throw error;
    }
  }

  private getNotificationPayloadById(
    eventPayload: BalanceEventPayload,
    notificationId: string,
  ) {
    const notificationPayload =
      this.createBalanceNotificationPayload(eventPayload);
    const notifications = Array.isArray(notificationPayload)
      ? notificationPayload
      : [notificationPayload];

    return notifications.find(
      (notification) => notification.notificationId === notificationId,
    );
  }
}
