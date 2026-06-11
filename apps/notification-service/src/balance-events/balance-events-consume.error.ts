import { BadRequestException } from '@nestjs/common';

export const BALANCE_EVENTS_CONSUME_ERROR_CODE = {
  INVALID_PAYLOAD_SHAPE: 'INVALID_PAYLOAD_SHAPE',
  UNSUPPORTED_EVENT_TYPE: 'UNSUPPORTED_EVENT_TYPE',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
} as const;

type BalanceEventsConsumeErrorCode =
  (typeof BALANCE_EVENTS_CONSUME_ERROR_CODE)[keyof typeof BALANCE_EVENTS_CONSUME_ERROR_CODE];

export class BalanceEventsConsumeError extends BadRequestException {
  constructor(
    public readonly code: BalanceEventsConsumeErrorCode,
    message: string,
    public readonly validationErrors?: string[],
  ) {
    super(message);
    this.name = 'BalanceEventsConsumeError';
  }

  static InvalidPayloadShape(message: string) {
    return new BalanceEventsConsumeError(
      BALANCE_EVENTS_CONSUME_ERROR_CODE.INVALID_PAYLOAD_SHAPE,
      message,
    );
  }

  static UnsupportedEventType(eventType: string) {
    return new BalanceEventsConsumeError(
      BALANCE_EVENTS_CONSUME_ERROR_CODE.UNSUPPORTED_EVENT_TYPE,
      `Unsupported balance event type: ${eventType}`,
    );
  }

  static ValidationError(validationErrors: string[]) {
    return new BalanceEventsConsumeError(
      BALANCE_EVENTS_CONSUME_ERROR_CODE.VALIDATION_ERROR,
      'Invalid balance transfer event payload schema.',
      validationErrors,
    );
  }

  static isNonRetryable(error: unknown): error is BalanceEventsConsumeError {
    return error instanceof BalanceEventsConsumeError;
  }
}
