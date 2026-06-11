import { Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import {
  BALANCE_EVENT_TYPE,
  type BalanceEventType,
  type BalanceEventPayload,
  BalanceTransferSuccessEvent,
} from '@app/balance/events/types';
import { BalanceEventsConsumeError } from '../balance-events-consume.error';

type BalanceEventLike = {
  eventType?: unknown;
};

type BalanceEventPayloadClass<T = BalanceEventPayload> = new () => T;
const BALANCE_EVENT_PAYLOAD_CLASS_BY_TYPE = {
  [BALANCE_EVENT_TYPE.TRANSFER_SUCCESS]: BalanceTransferSuccessEvent,
} as const satisfies Partial<
  Record<BalanceEventType, BalanceEventPayloadClass>
>;

@Injectable()
export class BalanceEventPayloadPipe implements PipeTransform {
  async transform(value: unknown) {
    if (!this.isObject(value)) {
      throw BalanceEventsConsumeError.InvalidPayloadShape(
        'Balance event payload must be an object.',
      );
    }

    const { eventType } = value as BalanceEventLike;
    if (typeof eventType !== 'string') {
      throw BalanceEventsConsumeError.InvalidPayloadShape(
        'Balance event type must be a string.',
      );
    }

    if (!this.isSupportedEventType(eventType)) {
      throw BalanceEventsConsumeError.UnsupportedEventType(String(eventType));
    }

    const EventPayloadClass = BALANCE_EVENT_PAYLOAD_CLASS_BY_TYPE[eventType];
    return await this.validateByClass(value, EventPayloadClass);
  }

  private async validateByClass(
    payload: unknown,
    EventPayloadClass: BalanceEventPayloadClass,
  ): Promise<BalanceEventPayload> {
    const instance = plainToInstance(EventPayloadClass, payload, {
      enableImplicitConversion: true,
    });

    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    });
    if (errors.length > 0) {
      throw BalanceEventsConsumeError.ValidationError(
        this.flattenValidationErrors(errors),
      );
    }

    return instance;
  }

  private isObject(value: unknown): value is object {
    return typeof value === 'object' && value !== null;
  }

  private isSupportedEventType(
    eventType: string,
  ): eventType is keyof typeof BALANCE_EVENT_PAYLOAD_CLASS_BY_TYPE {
    return eventType in BALANCE_EVENT_PAYLOAD_CLASS_BY_TYPE;
  }

  private flattenValidationErrors(
    errors: ValidationError[],
    parentPath?: string,
  ): string[] {
    const flattened: string[] = [];

    for (const error of errors) {
      const currentPath = parentPath
        ? `${parentPath}.${error.property}`
        : error.property;

      if (error.constraints) {
        for (const message of Object.values(error.constraints)) {
          flattened.push(`${currentPath}: ${message}`);
        }
      }

      if (error.children?.length) {
        flattened.push(
          ...this.flattenValidationErrors(error.children, currentPath),
        );
      }
    }

    return flattened;
  }
}
