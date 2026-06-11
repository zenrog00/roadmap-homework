import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { KAFKA_BALANCE_EVENTS_DLQ_TOPIC } from '@app/balance/events';
import { KAFKA_BALANCE_EVENTS_DLQ_CLIENT } from './balance-events.constants';

export interface PublishDlqInput {
  sourceTopic: string;
  sourcePartition: number;
  sourceOffset: string;
  errorMessage: string;
  originalPayload: unknown;
}

@Injectable()
export class BalanceEventsDlqService implements OnModuleInit {
  private readonly logger = new Logger(BalanceEventsDlqService.name);

  constructor(
    @Inject(KAFKA_BALANCE_EVENTS_DLQ_CLIENT)
    private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    await this.kafkaClient.connect();
  }

  async publish(input: PublishDlqInput) {
    const payload = this.createDlqPayload(input);

    await firstValueFrom(
      this.kafkaClient.emit(KAFKA_BALANCE_EVENTS_DLQ_TOPIC, {
        key: this.extractEventId(payload.originalPayload) ?? input.sourceOffset,
        headers: {
          sourceTopic: input.sourceTopic,
          sourcePartition: String(input.sourcePartition),
          sourceOffset: input.sourceOffset,
        },
        value: payload,
      }),
    );
  }

  private createDlqPayload(input: PublishDlqInput) {
    return {
      sourceTopic: input.sourceTopic,
      sourcePartition: input.sourcePartition,
      sourceOffset: input.sourceOffset,
      errorMessage: input.errorMessage,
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
