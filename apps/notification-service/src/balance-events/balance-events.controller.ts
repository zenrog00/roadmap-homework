import { KAFKA_BALANCE_EVENTS_TOPIC } from '@app/balance/events';
import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import {
  commitKafkaOffset,
  getErrorMessage,
  getKafkaContextMetadata,
} from '@app/utils';
import { BalanceEventsService } from './balance-events.service';
import { BalanceEventPayloadPipe } from './pipes/balance-event-payload.pipe';
import {
  BALANCE_EVENTS_ERROR_CODE,
  BalanceEventsConsumeError,
} from './balance-events-consume.error';
import { BalanceEventsDlqService } from './balance-events-dlq.service';
import { extractEventMetadata } from '../utils/event-metadata';

@Controller()
export class BalanceEventsController {
  private readonly logger = new Logger(BalanceEventsController.name);

  constructor(
    private readonly balanceEventsService: BalanceEventsService,
    private readonly balanceEventsDlqService: BalanceEventsDlqService,
    private readonly balanceEventPayloadPipe: BalanceEventPayloadPipe,
  ) {}

  @EventPattern(KAFKA_BALANCE_EVENTS_TOPIC)
  async handleBalanceEvents(
    @Payload() rawPayload: unknown,
    @Ctx() ctx: KafkaContext,
  ) {
    const { topic, partition, offset } = getKafkaContextMetadata(ctx);

    try {
      const eventPayload =
        await this.balanceEventPayloadPipe.transform(rawPayload);
      await this.balanceEventsService.sendBalanceEventNotification(
        eventPayload,
      );
      await commitKafkaOffset(ctx);
    } catch (error) {
      if (!this.isNonRetryableError(error)) {
        this.logger.warn(
          `Retrying balance event processing topic=${topic} partition=${partition} offset=${offset} error=${getErrorMessage(error)}`,
        );
        throw error;
      }

      await this.handleNonRetryableError(error, rawPayload, ctx);
    }
  }

  private isNonRetryableError(error: unknown) {
    return BalanceEventsConsumeError.isNonRetryable(error);
  }

  private async handleNonRetryableError(
    error: BalanceEventsConsumeError,
    rawPayload: unknown,
    ctx: KafkaContext,
  ) {
    const { topic, partition, offset } = getKafkaContextMetadata(ctx);
    const errorCode = error.code;
    const eventMetadata = extractEventMetadata(rawPayload);

    await this.balanceEventsDlqService.publish({
      sourceTopic: topic,
      sourcePartition: partition,
      sourceOffset: offset,
      errorCode,
      errorMessage: getErrorMessage(error),
      validationErrors: this.extractValidationErrors(error),
      originalPayload: rawPayload,
    });

    await commitKafkaOffset(ctx);
    this.logger.warn(
      `Moved balance event to DLQ topic=${topic} partition=${partition} offset=${offset} eventType=${eventMetadata.eventType} eventId=${eventMetadata.eventId} errorCode=${errorCode}`,
    );
  }

  private extractValidationErrors(
    error: BalanceEventsConsumeError,
  ): string[] | undefined {
    if (error.code === BALANCE_EVENTS_ERROR_CODE.VALIDATION_ERROR) {
      return error.validationErrors;
    }

    return undefined;
  }
}
