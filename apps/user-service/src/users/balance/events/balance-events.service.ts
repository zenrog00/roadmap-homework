import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Transactional } from 'typeorm-transactional';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import {
  BALANCE_EVENTS_OUTBOX_STATUS,
  type BalanceEventType,
  type CreateEventOutboxInput,
} from '@app/balance/events/types';
import { UsersService } from '../../users.service';
import { BalanceEventsPayloadFactories } from './balance-events-payload-factories';
import { CreateTransferSuccessEvent } from '@app/balance/events/types';

@Injectable()
export class BalanceEventsService {
  private readonly logger = new Logger(BalanceEventsService.name);

  constructor(
    private readonly balanceEventsOutboxRepository: BalanceEventsOutboxRepository,
    private readonly usersService: UsersService,
  ) {}
  async createBalanceEventOutbox(input: CreateEventOutboxInput) {
    this.validateSupportedEventType(input.eventType);

    const aggregateId = this.getAggregateId(input);
    const eventAlreadyExists =
      await this.balanceEventsOutboxRepository.existsByEventTypeAndAggregateId(
        input.eventType,
        aggregateId,
      );

    if (eventAlreadyExists) {
      this.logger.log(
        `Skipping outbox insert for duplicate event aggregateId=${aggregateId} eventType=${input.eventType}`,
      );
      return;
    }

    const eventPayload = await this.createBalanceEventPayload(input);
    await this.balanceEventsOutboxRepository.save({
      id: eventPayload.eventId,
      eventType: eventPayload.eventType,
      aggregateId: eventPayload.aggregateId,
      payload: eventPayload,
      createdAt: eventPayload.createdAt,
    });
  }

  async createBalanceEventPayload(input: CreateEventOutboxInput) {
    switch (input.eventType) {
      case 'transfer.success':
        return await this.createTransferSuccessPayload(input);
    }
  }

  @Transactional()
  async claimPendingBatch(limit: number) {
    const pendingBatch =
      await this.balanceEventsOutboxRepository.findPendingForUpdate(limit);

    if (!pendingBatch.length) {
      return [];
    }

    const lockedAt = new Date();
    await this.balanceEventsOutboxRepository.markAsPublishing(
      pendingBatch.map((event) => event.id),
      lockedAt,
    );

    return pendingBatch.map((event) => ({
      ...event,
      status: BALANCE_EVENTS_OUTBOX_STATUS.PUBLISHING,
      lockedAt,
    }));
  }

  private async createTransferSuccessPayload(
    input: CreateTransferSuccessEvent,
  ) {
    const senderId = input.senderOperation.userId;
    const recipientId = input.recipientOperation.userId;

    const [sender, recipient] = await Promise.all([
      this.usersService.findOneBy({ id: senderId }),
      this.usersService.findOneBy({ id: recipientId }),
    ]);

    if (!sender || !recipient) {
      throw new NotFoundException(`User's data not found!`);
    }

    const senderUsername = sender.username;
    const recipientUsername = recipient.username;

    return BalanceEventsPayloadFactories[input.eventType]({
      ...input,
      senderUsername,
      recipientUsername,
    });
  }

  private validateSupportedEventType(eventType: BalanceEventType) {
    if (!(eventType in BalanceEventsPayloadFactories)) {
      throw new InternalServerErrorException(
        `Notifications for ${eventType} events are not supported yet!`,
      );
    }
  }

  private getAggregateId(input: CreateEventOutboxInput) {
    switch (input.eventType) {
      case 'transfer.success':
        return input.senderOperation.transferId;
    }
  }
}
