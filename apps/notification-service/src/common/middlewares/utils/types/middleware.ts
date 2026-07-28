import type { Server } from 'socket.io';

export type MiddlewareFunction = Parameters<Server['use']>[0];
export type NextArg = Parameters<MiddlewareFunction>[1];
