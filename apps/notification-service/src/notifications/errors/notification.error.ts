export const NOTIFICATION_ERROR_CODE = {
  NO_ACTIVE_SOCKETS: 'NO_ACTIVE_SOCKETS',
  ACK_TIMEOUT: 'ACK_TIMEOUT',
} as const;

type NotificationErrorCode =
  (typeof NOTIFICATION_ERROR_CODE)[keyof typeof NOTIFICATION_ERROR_CODE];

export class NotificationError extends Error {
  constructor(
    public readonly code: NotificationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'NotificationError';
  }

  static NoActiveSockets(room: string) {
    return new NotificationError(
      NOTIFICATION_ERROR_CODE.NO_ACTIVE_SOCKETS,
      `No active sockets in room ${room}`,
    );
  }

  static AckTimeout(notificationId: string, userId: string) {
    return new NotificationError(
      NOTIFICATION_ERROR_CODE.ACK_TIMEOUT,
      `Notification ack timeout for notificationId=${notificationId} userId=${userId}`,
    );
  }

  static isRetryableDeliveryError(error: unknown): error is NotificationError {
    if (!(error instanceof NotificationError)) {
      return false;
    }

    return (
      error.code === NOTIFICATION_ERROR_CODE.NO_ACTIVE_SOCKETS ||
      error.code === NOTIFICATION_ERROR_CODE.ACK_TIMEOUT
    );
  }
}
