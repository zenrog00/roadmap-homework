import {
  BALANCE_OPERATION,
  BALANCE_OPERATION_RESULT,
  type BalanceOperation,
  type BalanceOperationResult,
} from '../../types';
import type { SuccessfulBalanceOperation } from '../../types';
import { Type } from 'class-transformer';
import {
  Equals,
  IsDate,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

// for the sake of simplicity in the pet project homework
// current balance events support only transfer success
// and these types are made to support future extensions

function buildEventType<
  Op extends BalanceOperation,
  Res extends BalanceOperationResult,
>(operation: Op, result: Res): `${Op}.${Res}` {
  return `${operation}.${result}`;
}

type BalanceEventTypeKey =
  `${Uppercase<BalanceOperation>}_${Uppercase<BalanceOperationResult>}`;

export type BalanceEventType = `${BalanceOperation}.${BalanceOperationResult}`;

export const BALANCE_EVENT_TYPE = {
  TRANSFER_SUCCESS: buildEventType(
    BALANCE_OPERATION.TRANSFER,
    BALANCE_OPERATION_RESULT.SUCCESS,
  ),
} as const satisfies Partial<Record<BalanceEventTypeKey, BalanceEventType>>;

export const BALANCE_EVENTS_OUTBOX_STATUS = {
  PENDING: 'pending',
  PUBLISHING: 'publishing',
  PUBLISHED: 'published',
} as const;

export type BalanceEventsOutboxStatus =
  (typeof BALANCE_EVENTS_OUTBOX_STATUS)[keyof typeof BALANCE_EVENTS_OUTBOX_STATUS];

// class-based contracts are the single source of truth for payload
// typing and runtime validation in consumers
export class BalanceTransferParticipant {
  @IsString()
  @IsNotEmpty()
  operationId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  resultBalance: string;
}

export class BalanceTransferParticipants {
  @ValidateNested()
  @Type(() => BalanceTransferParticipant)
  sender: BalanceTransferParticipant;

  @ValidateNested()
  @Type(() => BalanceTransferParticipant)
  recipient: BalanceTransferParticipant;
}

// BalanceEventPayload stores full snapshot of message
// that will be sent through message broker
// including duplicates of other columns
// to keep full exact payload for historicity, to support future versioning
// and to prevent data mismatches when for example username of participants
// changes between balance operation and event publishing
export class BalanceTransferSuccessEvent {
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @IsString()
  @IsNotEmpty()
  aggregateId: string;

  @Equals(BALANCE_EVENT_TYPE.TRANSFER_SUCCESS)
  eventType: 'transfer.success';

  @Type(() => Date)
  @IsDate()
  createdAt: Date;

  @IsString()
  @IsNotEmpty()
  amount: string;

  @ValidateNested()
  @Type(() => BalanceTransferParticipants)
  participants: BalanceTransferParticipants;
}

// discriminated union opened to extension with other event types
export type BalanceEventPayload = BalanceTransferSuccessEvent;

type TransferSuccessEventType = Extract<BalanceEventType, 'transfer.success'>;
type SingleOperationSuccessEventType = Extract<
  BalanceEventType,
  'deposit.success' | 'withdrawal.success'
>;

interface TransferSuccessfulBalanceOperation extends SuccessfulBalanceOperation {
  transferId: string;
}

export interface CreateTransferSuccessEvent {
  eventType: TransferSuccessEventType;
  senderOperation: TransferSuccessfulBalanceOperation;
  recipientOperation: TransferSuccessfulBalanceOperation;
  senderUsername?: string;
  recipientUsername?: string;
}

export interface CreateSingleOperationSuccessEvent {
  eventType: SingleOperationSuccessEventType;
  operation: SuccessfulBalanceOperation;
}

// discriminated union opened to extension with other event types
export type CreateEventOutboxInput = CreateTransferSuccessEvent;
// should be used when other balance operation events will be supported
// | CreateSingleOperationSuccessEvent;
