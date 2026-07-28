import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { KAFKA_BALANCE_EVENTS_DLQ_TOPIC } from '@app/balance/events';
import { getErrorMessage } from '@app/utils';
import { KAFKA_BALANCE_EVENTS_DLQ_CLIENT } from './balance-events.constants';
import { extractEventMetadata } from '../utils/event-metadata';
import { type BalanceEventsErrorCode } from './balance-events-consume.error';

export interface PublishDlqInput {
  sourceTopic: string;
  sourcePartition: number;
  sourceOffset: string;
  errorCode: BalanceEventsErrorCode;
  errorMessage: string;
  validationErrors?: string[];
  originalPayload: unknown;
}

@Injectable()
export class BalanceEventsDlqService implements OnModuleInit {
  private readonly logger = new Logger(BalanceEventsDlqService.name);
  private dlqPublishedTotal = 0;

  constructor(
    @Inject(KAFKA_BALANCE_EVENTS_DLQ_CLIENT)
    private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    this.logger.log(
      'Connecting Kafka DLQ producer client=notification-service-balance-events-dlq',
    );
    await this.kafkaClient.connect();
    this.logger.log(
      'Kafka DLQ producer connected client=notification-service-balance-events-dlq',
    );
  }

  async publish(input: PublishDlqInput) {
    const payload = this.createDlqPayload(input);
    const eventMetadata = extractEventMetadata(payload.originalPayload);

    try {
      await firstValueFrom(
        this.kafkaClient.emit(KAFKA_BALANCE_EVENTS_DLQ_TOPIC, {
          key:
            this.extractEventId(payload.originalPayload) ?? input.sourceOffset,
          headers: {
            sourceTopic: input.sourceTopic,
            sourcePartition: String(input.sourcePartition),
            sourceOffset: input.sourceOffset,
          },
          value: payload,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to publish balance event to DLQ topic=${input.sourceTopic} partition=${input.sourcePartition} offset=${input.sourceOffset} eventType=${eventMetadata.eventType} eventId=${eventMetadata.eventId} errorCode=${input.errorCode} error=${getErrorMessage(error)}`,
      );
      throw error;
    }

    this.dlqPublishedTotal += 1;
    this.logger.warn(
      `Published balance event to DLQ topic=${input.sourceTopic} partition=${input.sourcePartition} offset=${input.sourceOffset} eventType=${eventMetadata.eventType} eventId=${eventMetadata.eventId} errorCode=${input.errorCode} balance_events_dlq_published_total=${this.dlqPublishedTotal}`,
    );
  }

  private createDlqPayload(input: PublishDlqInput) {
    return {
      sourceTopic: input.sourceTopic,
      sourcePartition: input.sourcePartition,
      sourceOffset: input.sourceOffset,
      errorCode: input.errorCode,
      errorMessage: input.errorMessage,
      validationErrors: input.validationErrors,
      failedAt: new Date().toISOString(),
      originalPayload: input.originalPayload,
    };
  }

  private extractEventId(payload: unknown): string | undefined {
    if (!this.hasEventId(payload)) {
      return undefined;
    }

    return payload.eventId;
  }

  private hasEventId(payload: unknown): payload is { eventId: string } {
    if (typeof payload !== 'object' || payload === null) {
      return false;
    }

    return (
      'eventId' in payload &&
      typeof (payload as { eventId?: unknown }).eventId === 'string'
    );
  }
}
