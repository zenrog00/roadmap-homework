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
    const clientId = client.data.user.id;
    const room = `user:${clientId}`;
    await client.join(room);
  }
}
