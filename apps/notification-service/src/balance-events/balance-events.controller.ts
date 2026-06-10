import { KAFKA_BALANCE_EVENTS_TOPIC } from '@app/balance/events';
import { Controller } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  Payload,
} from '@nestjs/microservices';
import { type BalanceEventPayload } from '@app/balance/events/types';
import { commitKafkaOffset } from '@app/utils';
import { BalanceEventsService } from './balance-events.service';
import { BalanceEventPayloadPipe } from './pipes/balance-event-payload.pipe';

@Controller()
export class BalanceEventsController {
  constructor(private readonly balanceEventsService: BalanceEventsService) {}

  @EventPattern(KAFKA_BALANCE_EVENTS_TOPIC)
  async handleBalanceEvents(
    @Payload(BalanceEventPayloadPipe) eventPayload: BalanceEventPayload,
    @Ctx() ctx: KafkaContext,
  ) {
    await this.balanceEventsService.sendBalanceEventNotification(eventPayload);
    await commitKafkaOffset(ctx);
  }
}
