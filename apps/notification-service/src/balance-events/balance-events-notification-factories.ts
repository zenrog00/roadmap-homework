import {
  BalanceEventPayload,
  BalanceEventType,
  BalanceTransferParticipants,
  BalanceTransferSuccessEvent,
} from '@app/balance/events/types';
import {
  NOTIFICATION_TYPE,
  NotificationPayload,
  NotificationPayloadFactory,
} from '../utils/types';

type BalanceNotificationPayload = NotificationPayload<
  typeof NOTIFICATION_TYPE.BALANCE_OPERATION
>;

type BalanceEventNotificationFactory = NotificationPayloadFactory<
  BalanceEventPayload,
  BalanceNotificationPayload | BalanceNotificationPayload[]
>;

function buildTransferParticipantNotificationBase(
  input: BalanceTransferSuccessEvent,
  role: keyof BalanceTransferParticipants,
): Omit<BalanceNotificationPayload, 'message'> {
  const participant = input.participants[role];

  return {
    notificationId: `${input.eventId}:${participant.operationId}`,
    notificationType: NOTIFICATION_TYPE.BALANCE_OPERATION,
    eventType: input.eventType,
    userId: participant.userId,
    createdAt: input.createdAt,
  };
}

const transferSuccessNotificationFactory: BalanceEventNotificationFactory = (
  input: BalanceTransferSuccessEvent,
) => [
  {
    ...buildTransferParticipantNotificationBase(input, 'sender'),
    // building multiline string through join to preserve consistent indentation
    message: [
      `Transferred ${input.amount} to ${input.participants['recipient'].username}`,
      `Current balance: ${input.participants.sender.resultBalance}`,
    ].join('\n'),
  },
  {
    ...buildTransferParticipantNotificationBase(input, 'recipient'),
    message: [
      `Received ${input.amount} from ${input.participants['sender'].username}`,
      `Current balance: ${input.participants.recipient.resultBalance}`,
    ].join('\n'),
  },
];

export const BalanceNotificationFactories = {
  'transfer.success': transferSuccessNotificationFactory,
} as const satisfies Partial<
  Record<BalanceEventType, BalanceEventNotificationFactory>
>;
