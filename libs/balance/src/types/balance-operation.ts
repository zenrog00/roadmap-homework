export const BALANCE_OPERATION = {
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  TRANSFER: 'transfer',
} as const;

export type BalanceOperation =
  (typeof BALANCE_OPERATION)[keyof typeof BALANCE_OPERATION];

export const BALANCE_OPERATION_RESULT = {
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

export type BalanceOperationResult =
  (typeof BALANCE_OPERATION_RESULT)[keyof typeof BALANCE_OPERATION_RESULT];

export interface BalanceOperationInput {
  userId: string;
  amount: string;
  idempotencyKey: string;
  counterpartyUserId?: string;
  transferId?: string;
}

export interface BalanceTransferOperationInput extends Omit<
  BalanceOperationInput,
  'transferId'
> {
  counterpartyUserId: string;
}

export interface ApplyBalanceOperationInput extends BalanceOperationInput {
  counterpartyUserId: string;
  operationType: BalanceOperation;
}

export interface SuccessfulBalanceOperation extends ApplyBalanceOperationInput {
  resultBalance: string;
  operationId: string;
}

export interface IdempotentBalanceOperationResult {
  operation: SuccessfulBalanceOperation;
  isReplay: boolean;
}
