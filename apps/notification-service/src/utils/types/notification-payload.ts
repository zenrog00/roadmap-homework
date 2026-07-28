export const NOTIFICATION_TYPE = {
  BALANCE_OPERATION: 'balance-operation',
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export interface NotificationPayload<
  NType extends NotificationType = NotificationType,
> {
  notificationId: string;
  notificationType: NType;
  eventType: string;
  userId: string;
  createdAt: Date;
  message: string;
}

export type NotificationPayloadFactory<
  I extends object = object,
  O extends NotificationPayload | NotificationPayload[] =
    | NotificationPayload
    | NotificationPayload[],
> = (input: I) => O;
