import { Injectable } from '@nestjs/common';
import { BalanceEventsOutboxRepository } from './balance-events-outbox.repository';
import type { CreateEventOutboxInput } from './types';

@Injectable()
export class BalanceEventsService {
  constructor(
    private readonly balanceEventsOutboxRepository: BalanceEventsOutboxRepository,
  ) {}

  async createBalanceEventOutbox(input: CreateEventOutboxInput) {
    return Promise.resolve(input);
  }
}
