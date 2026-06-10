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
import { NotificationPayload } from '../utils/types';
import { Cron } from '@nestjs/schedule';
import {
  BALANCE_NOTIFICATIONS_DELIVERY_BATCH_SIZE,
  BALANCE_NOTIFICATIONS_DELIVERY_CRON_PATTERN,
  BALANCE_NOTIFICATIONS_STALE_LOCK_RELEASE_CRON_PATTERN,
  BALANCE_NOTIFICATIONS_STALE_LOCK_TIMEOUT_MS,
} from './balance-events.constants';
import {
  BalanceNotificationsRepository,
  ClaimedBalanceNotification,
} from './balance-notifications.repository';

type DeliveryAttemptResult = 'published' | 'retryable';

@Injectable()
export class BalanceEventsService {
  private readonly logger = new Logger(BalanceEventsService.name);
  private readonly batchSize: number =
    BALANCE_NOTIFICATIONS_DELIVERY_BATCH_SIZE;
  private readonly staleLockTimeoutMs: number =
    BALANCE_NOTIFICATIONS_STALE_LOCK_TIMEOUT_MS;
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
    let retryable = 0;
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
            if (result.value === 'published') {
              ++published;
            } else {
              ++retryable;
            }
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
      retryable: ${retryable}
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
    payloadOverride?: NotificationPayload,
  ): Promise<DeliveryAttemptResult> {
    try {
      const payload = payloadOverride
        ? payloadOverride
        : this.buildNotificationPayloadFromStoredEvent(notification);
      await this.notificationsService.sendNotification(payload, true);
      await this.balanceNotificationsRepository.markPublished(
        notification.notificationId,
      );
      return 'published';
    } catch (error) {
      await this.balanceNotificationsRepository.markPublishFailed(
        notification.notificationId,
      );

      if (NotificationError.isRetryableDeliveryError(error)) {
        return 'retryable';
      }

      throw error;
    }
  }

  private async processSingleNotification(
    notification: NotificationPayload,
    eventPayload: BalanceEventPayload,
  ) {
    await this.balanceNotificationsRepository.upsertNotification(
      notification,
      eventPayload,
    );

    const isClaimed =
      await this.balanceNotificationsRepository.claimPendingNotification(
        notification.notificationId,
      );

    // notification can already be in publishing/published status because of
    // retries or parallel consumers, so only the claimer should send it
    if (!isClaimed) {
      return;
    }

    await this.deliverClaimedNotification(
      {
        notificationId: notification.notificationId,
        payload: eventPayload,
        message: notification.message,
      },
      notification,
    );
  }

  private buildNotificationPayloadFromStoredEvent(
    notification: ClaimedBalanceNotification,
  ): NotificationPayload {
    const { payload: eventPayload, notificationId, message } = notification;
    const notificationPayload =
      this.createBalanceNotificationPayload(eventPayload);
    const notifications = Array.isArray(notificationPayload)
      ? notificationPayload
      : [notificationPayload];
    const generatedPayload = notifications.find(
      (item) => item.notificationId === notificationId,
    );

    if (!generatedPayload) {
      throw new InternalServerErrorException(
        `Notification payload not found for notificationId=${notificationId}`,
      );
    }

    return {
      ...generatedPayload,
      // keep original persisted text on retries instead of regenerating message
      message,
    };
  }
}
