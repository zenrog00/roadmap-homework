import type { BalanceOperation } from './balance-operation-type';

export interface ApplyIdempotentBalanceOperationInput {
  userId: string;
  counterpartyUserId: string;
  idempotencyKey: string;
  operationType: BalanceOperation;
  amount: string;
  transferId?: string;
}
