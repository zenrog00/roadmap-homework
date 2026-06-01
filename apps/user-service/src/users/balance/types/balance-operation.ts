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
