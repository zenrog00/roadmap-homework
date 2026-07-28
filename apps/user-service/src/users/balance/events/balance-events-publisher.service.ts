import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  KAFKA_BALANCE_EVENTS_CLIENT,
  BALANCE_EVENTS_PUBLISHER_CRON_PATTERN,
  BALANCE_EVENTS_STALE_LOCK_RELEASE_CRON_PATTERN,
} from './balance-events.constants';
import { KAFKA_BALANCE_EVENTS_TOPIC } from '@app/balance/events';
import { getErrorMessage } from '@app/utils';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import { BalanceEventsService } from './balance-events.service';
import { BalanceEventsOutbox } from './entities';

@Injectable()
export class BalanceEventsPublisherService implements OnModuleInit {
  private readonly logger = new Logger(BalanceEventsPublisherService.name);
  private readonly batchSize = 100;
  private readonly staleLockTimeoutMs = 60 * 1000;
  private isPublishingRunning = false;

  constructor(
    @Inject(KAFKA_BALANCE_EVENTS_CLIENT)
    private readonly kafkaClient: ClientKafka,
    private readonly balanceEventsService: BalanceEventsService,
    private readonly balanceEventsOutboxRepository: BalanceEventsOutboxRepository,
  ) {}

  async onModuleInit() {
    this.logger.log(
      'Connecting Kafka balance-events producer client=user-service-balance-events',
    );
    await this.kafkaClient.connect();
    this.logger.log(
      'Kafka balance-events producer connected client=user-service-balance-events',
    );
  }

  @Cron(BALANCE_EVENTS_PUBLISHER_CRON_PATTERN, { timeZone: 'Europe/Moscow' })
  private async publishPendingOutboxEvents() {
    if (this.isPublishingRunning) {
      this.logger.warn(
        'Balance events outbox publisher is still running; skipping this tick',
      );
      return;
    }

    this.isPublishingRunning = true;

    let processed = 0;
    let published = 0;
    let failed = 0;

    try {
      while (true) {
        const outboxBatch = await this.balanceEventsService.claimPendingBatch(
          this.batchSize,
        );

        if (!outboxBatch.length) {
          break;
        }
        this.logger.log(
          `Claimed balance-events outbox batch claimed=${outboxBatch.length}`,
        );

        const publishResults = await Promise.allSettled(
          outboxBatch.map((outboxEvent) =>
            this.publishOutboxEvent(outboxEvent).catch(async (error) => {
              await this.balanceEventsOutboxRepository.markPublishFailed(
                outboxEvent.id,
              );
              this.logger.warn(
                `Failed to publish outbox event id=${outboxEvent.id} type=${outboxEvent.eventType} topic=${KAFKA_BALANCE_EVENTS_TOPIC} key=${outboxEvent.aggregateId}: ${getErrorMessage(error)}`,
              );
              throw error;
            }),
          ),
        );

        processed += outboxBatch.length;

        for (const result of publishResults) {
          if (result.status === 'fulfilled') {
            ++published;
          } else {
            ++failed;
          }
        }

        if (outboxBatch.length < this.batchSize) {
          break;
        }
      }
    } finally {
      this.isPublishingRunning = false;
    }

    if (processed || failed) {
      this.logger.log(`Balance events outbox publishing job finished
      processed: ${processed}
      published: ${published}
      failed: ${failed}`);
    }
  }

  @Cron(BALANCE_EVENTS_STALE_LOCK_RELEASE_CRON_PATTERN, {
    timeZone: 'Europe/Moscow',
  })
  private async releaseStalePublishingLocks() {
    const lockedBefore = new Date(Date.now() - this.staleLockTimeoutMs);
    const released =
      await this.balanceEventsOutboxRepository.releaseStalePublishingLocks(
        lockedBefore,
      );

    if (released > 0) {
      this.logger.warn(`Released stale outbox publishing locks: ${released}`);
    }
  }

  private async publishOutboxEvent(outboxEvent: BalanceEventsOutbox) {
    await firstValueFrom(
      this.kafkaClient.emit(KAFKA_BALANCE_EVENTS_TOPIC, {
        key: outboxEvent.aggregateId,
        headers: {
          eventId: outboxEvent.id,
          eventType: outboxEvent.eventType,
        },
        value: outboxEvent.payload,
      }),
    );
    await this.balanceEventsOutboxRepository.markPublished(outboxEvent.id);
  }
}
