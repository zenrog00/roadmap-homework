import type { BalanceOperation } from './balance-operation';

export interface ApplyIdempotentBalanceOperationInput {
  userId: string;
  counterpartyUserId: string;
  idempotencyKey: string;
  operationType: BalanceOperation;
  amount: string;
  transferId?: string;
}
