import type { INestApplication } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

export class RealtimeIoAdapter extends IoAdapter {
  constructor(app: INestApplication, private readonly origin: string) {
    super(app);
  }

  override createIOServer(port: number | undefined, options?: ServerOptions): Server {
    return super.createIOServer(port, Object.assign({}, options, {
      cors: { origin: this.origin },
      allowRequest: (request: Parameters<NonNullable<ServerOptions['allowRequest']>>[0],
        callback: Parameters<NonNullable<ServerOptions['allowRequest']>>[1]) => {
        const origin = request.headers.origin;
        callback(null, origin === undefined || origin === this.origin);
      },
    }));
  }
}
