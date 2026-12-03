import { Injectable } from '@nestjs/common';
import type { RealtimeEvent } from './realtime-events';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class RealtimePublisher {
  constructor(private readonly gateway: RealtimeGateway) {}

  publish(events: readonly RealtimeEvent[]): void {
    for (const event of events) {
      const { flightId } = event.payload;
      const server = this.gateway.server;
      switch (event.name) {
        case 'seats.changed':
          server.to(`flight:${flightId}`).emit(event.name, event.payload);
          break;
        case 'occupancy.changed':
          server.to(`dashboard:${flightId}`).emit(event.name, event.payload);
          break;
        case 'flight.updated':
          server.to(['flights', `flight:${flightId}`, `dashboard:${flightId}`]).emit(event.name, event.payload);
          break;
        case 'selection.ended':
          server.to(`user:${event.userId}`).emit(event.name, event.payload);
          break;
      }
    }
  }
}
