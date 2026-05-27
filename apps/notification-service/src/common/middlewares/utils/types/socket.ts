import { AuthUser } from '@app/auth/utils/types';
import { DefaultEventsMap, Socket } from 'socket.io';

export interface SocketHandshakeAuth {
  token?: string;
}

export interface SocketData {
  user?: AuthUser;
}

export type MiddlewareSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>;
