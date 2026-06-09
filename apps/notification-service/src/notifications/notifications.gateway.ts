import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace } from 'socket.io';
import { createJwtAuthMiddleware } from '../common/middlewares/jwt-auth.middleware';
import { JwtService } from '@nestjs/jwt';
import { AuthSocket } from '../common/utils/types';
import { NotificationPayload } from '../utils/types';

@WebSocketGateway({ namespace: 'notifications' })
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection
{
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
    console.log('connect', room);
  }

  send(payload: NotificationPayload) {
    const { userId, notificationType } = payload;
    const room = this.getRoomName(userId);
    this.server.to(room).emit(notificationType, payload);
  }

  testNotification(userId: string) {
    const room = this.getRoomName(userId);
    this.server.to(room).emit('test', 'Hi!');
    console.log('sent', room);
  }

  private getRoomName(userId: string) {
    return `user:${userId}`;
  }
}
