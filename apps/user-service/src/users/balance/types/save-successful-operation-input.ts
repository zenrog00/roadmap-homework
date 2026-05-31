import type { BalanceOperation } from './balance-operation-type';

export interface SaveSuccessfulOperationInput {
  userId: string;
  counterpartyUserId: string;
  idempotencyKey: string;
  operationType: BalanceOperation;
  amount: string;
  resultBalance: string;
  operationId: string;
  transferId?: string;
}
