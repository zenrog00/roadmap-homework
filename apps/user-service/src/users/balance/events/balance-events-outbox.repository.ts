import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { BalanceEventsOutbox } from './entities';
import {
  BALANCE_EVENTS_OUTBOX_STATUS,
  type BalanceEventType,
} from '@app/balance/events/types';

// empty child class for future extension
// and for matching project codestyle
@Injectable()
export class BalanceEventsOutboxRepository extends Repository<BalanceEventsOutbox> {
  constructor(dataSource: DataSource) {
    super(BalanceEventsOutbox, dataSource.createEntityManager());
  }

  async existsByEventTypeAndAggregateId(
    eventType: BalanceEventType,
    aggregateId: string,
  ) {
    return await this.existsBy({ eventType, aggregateId });
  }

  async findPendingForUpdate(limit: number) {
    return await this.createQueryBuilder('outbox')
      .where('outbox.status = :status', {
        status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
      })
      .orderBy('outbox.createdAt', 'ASC')
      .addOrderBy('outbox.id', 'ASC')
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked')
      .limit(limit)
      .getMany();
  }

  async markAsPublishing(ids: string[], lockedAt: Date) {
    if (!ids.length) {
      return;
    }

    await this.createQueryBuilder()
      .update(BalanceEventsOutbox)
      .set({
        status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
        lockedAt,
      })
      .whereInIds(ids)
      .execute();
  }

  async markPublished(id: string) {
    await this.update(id, {
      status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHED,
      publishedAt: new Date(),
      lockedAt: null,
    });
  }

  async markPublishFailed(id: string) {
    await this.createQueryBuilder()
      .update(BalanceEventsOutbox)
      .set({
        status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
        lockedAt: null,
        attempts: () => '"attempts" + 1',
      })
      .where('id = :id', { id })
      .execute();
  }

  async releaseStalePublishingLocks(lockedBefore: Date) {
    const releaseResult = await this.createQueryBuilder()
      .update(BalanceEventsOutbox)
      .set({
        status: BALANCE_EVENTS_OUTBOX_STATUS.PENDING,
        lockedAt: null,
      })
      .where('status = :status', {
        status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
      })
      .andWhere('lockedAt IS NOT NULL')
      .andWhere('lockedAt < :lockedBefore', { lockedBefore })
      .execute();

    return releaseResult.affected ?? 0;
  }
}
