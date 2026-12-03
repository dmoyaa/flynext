import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import type { OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { AuthenticatedUser } from '../auth/auth-request';

type SubscriptionAck = { ok: true } | { ok: false; code: 'VALIDATION_ERROR' | 'UNAUTHENTICATED' };

@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwt: JwtService) {}

  afterInit(server: Server): void {
    server.use(async (socket, next) => {
      const token: unknown = socket.handshake.auth.token;
      if (token === undefined) {
        next();
        return;
      }

      try {
        if (typeof token !== 'string' || !token) throw new Error('Token inválido.');
        const { sub, role } = await this.jwt.verifyAsync<{ sub?: unknown; role?: unknown }>(token);
        if (typeof sub !== 'string' || !sub || (role !== 'CLIENT' && role !== 'ADMIN')) {
          throw new Error('Token inválido.');
        }
        const user: AuthenticatedUser = { id: sub, role };
        socket.data.user = user;
        next();
      } catch {
        next(Object.assign(new Error('UNAUTHENTICATED'), { data: { code: 'UNAUTHENTICATED' } }));
      }
    });
    server.on('connection', socket => {
      const user = socket.data.user as AuthenticatedUser | undefined;
      if (user) void socket.join(`user:${user.id}`);
    });
  }

  @SubscribeMessage('subscribe:flights')
  subscribeFlights(@ConnectedSocket() socket: Socket): Promise<SubscriptionAck> {
    return this.changeRoom(socket, 'flights', true);
  }

  @SubscribeMessage('unsubscribe:flights')
  unsubscribeFlights(@ConnectedSocket() socket: Socket): Promise<SubscriptionAck> {
    return this.changeRoom(socket, 'flights', false);
  }

  @SubscribeMessage('subscribe:flight')
  subscribeFlight(@ConnectedSocket() socket: Socket, @MessageBody() payload: unknown): Promise<SubscriptionAck> {
    return this.changeFlightRoom(socket, 'flight', payload, true);
  }

  @SubscribeMessage('unsubscribe:flight')
  unsubscribeFlight(@ConnectedSocket() socket: Socket, @MessageBody() payload: unknown): Promise<SubscriptionAck> {
    return this.changeFlightRoom(socket, 'flight', payload, false);
  }

  @SubscribeMessage('subscribe:dashboard')
  async subscribeDashboard(@ConnectedSocket() socket: Socket, @MessageBody() payload: unknown): Promise<SubscriptionAck> {
    if (!socket.data.user) return { ok: false, code: 'UNAUTHENTICATED' };
    return this.changeFlightRoom(socket, 'dashboard', payload, true);
  }

  @SubscribeMessage('unsubscribe:dashboard')
  unsubscribeDashboard(@ConnectedSocket() socket: Socket, @MessageBody() payload: unknown): Promise<SubscriptionAck> {
    return this.changeFlightRoom(socket, 'dashboard', payload, false);
  }

  private async changeFlightRoom(
    socket: Socket, room: 'flight' | 'dashboard', payload: unknown, subscribe: boolean,
  ): Promise<SubscriptionAck> {
    const flightId = typeof payload === 'object' && payload !== null && 'flightId' in payload
      ? payload.flightId
      : undefined;
    if (typeof flightId !== 'string' || !flightId.trim()) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    return this.changeRoom(socket, `${room}:${flightId}`, subscribe);
  }

  private async changeRoom(socket: Socket, room: string, subscribe: boolean): Promise<SubscriptionAck> {
    if (subscribe) {
      await socket.join(room);
    } else {
      await socket.leave(room);
    }
    return { ok: true };
  }
}
