import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Namespace } from 'socket.io';
import { createJwtAuthMiddleware } from '../common/middlewares/jwt-auth.middleware';
import { JwtService } from '@nestjs/jwt';
import { AuthSocket } from '../common/utils/types';
import { NotificationPayload } from '../utils/types';
import { NotificationError } from './errors/notification.error';

@WebSocketGateway({ namespace: 'notifications' })
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection
{
  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  @WebSocketServer()
  server: Namespace;

  afterInit() {
    this.server.use(createJwtAuthMiddleware(this.jwtService));
  }

  async handleConnection(client: AuthSocket) {
    const userId = client.data.user.id;
    const room = this.getRoomName(userId);
    await client.join(room);
    this.logger.log(`Socket client connected room=${room}`);
  }

  async send(payload: NotificationPayload, requireAck = false): Promise<void> {
    const { userId, notificationType } = payload;
    const room = this.getRoomName(userId);

    if (!requireAck) {
      this.server.to(room).emit(notificationType, payload);
      return;
    }

    const sockets = await this.server.in(room).fetchSockets();

    if (!sockets.length) {
      throw NotificationError.NoActiveSockets(room);
    }

    // consider delivery successful if at least one socket in the room
    // acknowledges the event within timeout
    try {
      await Promise.any(
        sockets.map(
          (socket) =>
            new Promise<void>((resolve, reject) => {
              socket
                .timeout(5000)
                .emit(notificationType, payload, (error: Error | null) => {
                  if (error) {
                    return reject(error);
                  }

                  resolve();
                });
            }),
        ),
      );
    } catch {
      throw NotificationError.AckTimeout(payload.notificationId, userId);
    }
  }

  testNotification(userId: string) {
    const room = this.getRoomName(userId);
    this.server.to(room).emit('test', 'Hi!');
    this.logger.log(`Test notification sent room=${room}`);
  }

  private getRoomName(userId: string) {
    return `user:${userId}`;
  }
}
