import { KAFKA_BALANCE_EVENTS_TOPIC } from '@app/balance/events';
import { BadRequestException, Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import { commitKafkaOffset, getKafkaContextMetadata } from '@app/utils/kafka';
import { BalanceEventsService } from './balance-events.service';
import { BalanceEventPayloadPipe } from './pipes/balance-event-payload.pipe';
import { BalanceEventsDlqService } from './balance-events-dlq.service';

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
    try {
      const eventPayload =
        await this.balanceEventPayloadPipe.transform(rawPayload);
      await this.balanceEventsService.sendBalanceEventNotification(
        eventPayload,
      );
      await commitKafkaOffset(ctx);
    } catch (error) {
      if (!this.isNonRetryableError(error)) {
        throw error;
      }

      await this.handleNonRetryableError(error, rawPayload, ctx);
    }
  }

  private isNonRetryableError(error: unknown) {
    return error instanceof BadRequestException;
  }

  private getErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }

  private async handleNonRetryableError(
    error: unknown,
    rawPayload: unknown,
    ctx: KafkaContext,
  ) {
    const { topic, partition, offset } = getKafkaContextMetadata(ctx);

    await this.balanceEventsDlqService.publish({
      sourceTopic: topic,
      sourcePartition: partition,
      sourceOffset: offset,
      errorMessage: this.getErrorMessage(error),
      originalPayload: rawPayload,
    });

    await commitKafkaOffset(ctx);
    this.logger.warn(
      `Moved balance event to DLQ topic=${topic} partition=${partition} offset=${offset}`,
    );
  }
}
