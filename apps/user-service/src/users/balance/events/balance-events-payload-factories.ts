import { v7 as uuidv7 } from 'uuid';
import {
  BalanceEventPayload,
  BalanceEventType,
  CreateEventOutboxInput,
} from '@app/balance/events/types';
import { CreateTransferSuccessEvent } from '@app/balance/events/types';

type BalanceEventPayloadFactory = (
  input: CreateEventOutboxInput,
) => BalanceEventPayload;

const TransferSuccessEventPayloadFactory: BalanceEventPayloadFactory = (
  input: CreateTransferSuccessEvent & {
    senderUsername: string;
    recipientUsername: string;
  },
) => ({
  eventId: uuidv7(),
  aggregateId: input.senderOperation.transferId,
  eventType: input.eventType,
  createdAt: new Date(),
  amount: input.senderOperation.amount,
  transferId: input.senderOperation.transferId,
  participants: {
    sender: {
      operationId: input.senderOperation.operationId,
      userId: input.senderOperation.userId,
      username: input.senderUsername,
      resultBalance: input.senderOperation.resultBalance,
    },
    recipient: {
      operationId: input.recipientOperation.operationId,
      userId: input.recipientOperation.userId,
      username: input.recipientUsername,
      resultBalance: input.recipientOperation.resultBalance,
    },
  },
});

export const BalanceEventsPayloadFactories = {
  'transfer.success': TransferSuccessEventPayloadFactory,
} as const satisfies Partial<
  Record<BalanceEventType, BalanceEventPayloadFactory>
>;
