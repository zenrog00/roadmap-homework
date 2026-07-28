import { JwtService } from '@nestjs/jwt';
import { MiddlewareFunction, NextArg } from './utils/types';
import { JwtPayload } from '@app/auth/strategies';
import { UnathorizedError } from '../errors';
import { AuthSocket, SocketHandshakeAuth } from '../utils/types';

export function createJwtAuthMiddleware(
  jwtService: JwtService,
): MiddlewareFunction {
  return (socket: AuthSocket, next: NextArg) => {
    try {
      // token can come from auth.token io argument
      const auth = socket.handshake.auth as SocketHandshakeAuth | undefined;
      const authToken = auth?.token;
      // or from Authorization header (should have Bearer prefix in that case)
      const authHeader = socket.handshake.headers.authorization;
      const authHeaderTokenPrefix = 'Bearer ';
      const headerToken =
        typeof authHeader === 'string' &&
        authHeader.startsWith(authHeaderTokenPrefix)
          ? authHeader.slice(authHeaderTokenPrefix.length)
          : undefined;

      const token = authToken ?? headerToken;
      if (!token) {
        return next(new UnathorizedError());
      }

      const payload = jwtService.verify<JwtPayload>(token);
      socket.data.user = {
        id: payload.sub,
        username: payload.username,
      };

      return next();
    } catch (err) {
      console.log(err);
      return next(new UnathorizedError());
    }
  };
}
