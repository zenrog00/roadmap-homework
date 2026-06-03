import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import type { CreateEventOutboxInput } from './types';
import { UsersService } from '../../users.service';
import { BalanceEventsPayloadFactories } from './balance-events-payload-factories';
import { CreateTransferSuccessEvent } from './types/balance-event-payload';

@Injectable()
export class BalanceEventsService {
  constructor(
    private readonly balanceEventsOutboxRepository: BalanceEventsOutboxRepository,
    private readonly usersService: UsersService,
  ) {}

  async createBalanceEventOutbox(input: CreateEventOutboxInput) {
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
    if (!(input.eventType in BalanceEventsPayloadFactories)) {
      throw new InternalServerErrorException(
        `Notifications for ${input.eventType} event are not supported yet!`,
      );
    }

    switch (input.eventType) {
      case 'transfer.success':
        return await this.createTransferSuccessPayload(input);
    }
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
}
