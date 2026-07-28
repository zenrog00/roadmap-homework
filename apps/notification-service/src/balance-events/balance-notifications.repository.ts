import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  BALANCE_EVENTS_OUTBOX_STATUS,
  type BalanceEventPayload,
} from '@app/balance/events/types';
import { type NotificationPayload } from '../utils/types';
import {
  BalanceNotification,
  type BalanceNotificationDocument,
} from './schemas';

export type ClaimedBalanceNotification = Pick<
  BalanceNotification,
  'notificationId' | 'payload' | 'message'
>;

@Injectable()
export class BalanceNotificationsRepository {
  constructor(
    @InjectModel(BalanceNotification.name)
    private readonly balanceNotificationModel: Model<BalanceNotificationDocument>,
  ) {}

  async upsertNotification(
    notification: NotificationPayload,
    eventPayload: BalanceEventPayload,
  ) {
    await this.balanceNotificationModel.updateOne(
      { notificationId: notification.notificationId },
      {
        $setOnInsert: {
          notificationId: notification.notificationId,
          userId: notification.userId,
          payload: eventPayload,
          message: notification.message,
        },
      },
      { upsert: true },
    );
  }

  async claimPendingBatch(
    limit: number,
  ): Promise<ClaimedBalanceNotification[]> {
    const pendingNotifications = await this.balanceNotificationModel
      .find({
        status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
        attempts: { $gt: 0 },
      })
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean()
      .exec();

    if (!pendingNotifications.length) {
      return [];
    }

    const claimedNotifications: ClaimedBalanceNotification[] = [];

    for (const notification of pendingNotifications) {
      const isClaimed = await this.claimPendingNotification(
        notification.notificationId,
      );

      if (!isClaimed) {
        continue;
      }

      claimedNotifications.push({
        notificationId: notification.notificationId,
        payload: notification.payload,
        message: notification.message,
      });
    }

    return claimedNotifications;
  }

  async markPublished(notificationId: string) {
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

  async markPublishFailed(notificationId: string) {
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

  async releaseStalePublishingLocks(lockedBefore: Date) {
    const releaseResult = await this.balanceNotificationModel.updateMany(
      {
        status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
        lockedAt: { $lt: lockedBefore },
      },
      {
        $set: {
          status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
          lockedAt: null,
        },
        $inc: { attempts: 1 },
      },
    );

    return releaseResult.modifiedCount;
  }

  async claimPendingNotification(notificationId: string) {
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
}
