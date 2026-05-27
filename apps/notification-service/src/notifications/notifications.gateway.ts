import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace } from 'socket.io';
import { createJwtAuthMiddleware } from '../common/middlewares/jwt-auth.middleware';
import { JwtService } from '@nestjs/jwt';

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

  handleConnection(client: any, ...args: any[]) {
    console.log(client);
    console.log(args);
  }
}
