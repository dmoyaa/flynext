import { Observable, Subscription, take } from 'rxjs';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'reconnected';

export type RealtimeRoom =
  | { kind: 'flights' }
  | { kind: 'flight' | 'dashboard'; flightId: string };

interface VersionedEvent {
  flightId: string;
  seatVersion: number;
}

type FlightStatus = 'SCHEDULED' | 'DELAYED' | 'CANCELLED';
type DisplayStatus = FlightStatus | 'SOLD_OUT';

export interface RealtimeEvents {
  'seats.changed': VersionedEvent & {
    reason: 'LOCKED' | 'RELEASED' | 'EXPIRED' | 'FLIGHT_CANCELLED' | 'CONFIRMED';
    seats: { id: string; seatCode: string; status: 'AVAILABLE' | 'LOCKED' | 'OCCUPIED'; lockedByUserId: string | null }[];
  };
  'occupancy.changed': VersionedEvent & {
    counts: { available: number; locked: number; occupied: number; total: number };
    displayStatus: DisplayStatus;
  };
  'flight.updated': VersionedEvent & {
    status: FlightStatus; soldOut: boolean; displayStatus: DisplayStatus; availableSeats: number;
  };
  'selection.ended': VersionedEvent & {
    selectionId: string; reason: 'EXPIRED' | 'FLIGHT_CANCELLED';
  };
}

type ViewEvent = Exclude<keyof RealtimeEvents, 'selection.ended'>;
type Ack = { ok: true } | { ok: false; code: string };

export type RealtimeUpdate<Snapshot, Event> =
  | { kind: 'syncing' | 'disconnected' }
  | { kind: 'snapshot'; snapshot: Snapshot }
  | { kind: 'event'; event: Event }
  | { kind: 'error'; error: unknown };

export interface RealtimeView<Snapshot, Event extends ViewEvent> {
  room: RealtimeRoom;
  event: Event;
  loadSnapshot: () => Observable<Snapshot>;
  versions: (snapshot: Snapshot) => Iterable<readonly [flightId: string, seatVersion: number]>;
  ignoreUnlistedFlights?: boolean;
}

interface RoomSubscription {
  users: number;
  joined?: Promise<void>;
}

const ackTimeoutMs = 5000;

export class RealtimeClient {
  private readonly socket: Socket;
  private readonly rooms = new Map<string, RoomSubscription>();
  private token: string | null = null;
  private started = false;
  private recovering = false;

  readonly selectionEnded = new Observable<RealtimeEvents['selection.ended']>(observer => {
    const listener = (event: RealtimeEvents['selection.ended']) => observer.next(event);
    this.socket.on('selection.ended', listener);
    return () => void this.socket.off('selection.ended', listener);
  });

  constructor(
    origin: string,
    private readonly onState: (state: ConnectionState) => void,
    private readonly onUnauthorized: (token: string) => void,
  ) {
    this.socket = io(origin, { autoConnect: false });
    this.socket.on('connect', () => {
      this.onState(this.recovering ? 'reconnected' : 'connected');
      this.recovering = false;
    });
    this.socket.on('disconnect', reason => {
      for (const subscription of this.rooms.values()) subscription.joined = undefined;
      if (!this.started) return;
      this.recovering = reason !== 'io client disconnect';
      this.onState('disconnected');
      if (!this.socket.active) this.socket.connect();
    });
    this.socket.on('connect_error', (error: Error & { data?: { code?: string } }) => {
      this.onState('disconnected');
      if (error.data?.code === 'UNAUTHENTICATED' && this.token) this.onUnauthorized(this.token);
    });
  }

  connect(token: string | null): void {
    if (this.started && this.token === token) return;
    this.started = false;
    this.socket.disconnect();
    this.token = token;
    this.socket.auth = token ? { token } : {};
    this.started = true;
    this.onState('connecting');
    this.socket.connect();
  }

  destroy(): void {
    this.started = false;
    this.socket.disconnect();
    this.socket.removeAllListeners();
    this.rooms.clear();
  }

  watch<Snapshot, Event extends ViewEvent>(
    view: RealtimeView<Snapshot, Event>,
  ): Observable<RealtimeUpdate<Snapshot, RealtimeEvents[Event]>> {
    return new Observable(observer => {
      const eventName: string = view.event;
      const scopedFlightId = view.room.kind === 'flights' ? undefined : view.room.flightId;
      const roomKey = scopedFlightId === undefined ? 'flights' : `${view.room.kind}:${scopedFlightId}`;
      const room = this.rooms.get(roomKey) ?? { users: 0 };
      this.rooms.set(roomKey, room);
      room.users++;

      const versions = new Map<string, number>();
      let pending: RealtimeEvents[Event][] = [];
      let request: Subscription | undefined;
      let generation = 0;
      let ready = false;

      const apply = (event: RealtimeEvents[Event]): boolean => {
        const version = versions.get(event.flightId);
        if (version === undefined) return view.ignoreUnlistedFlights === true;
        if (event.seatVersion > version + 1) return false;
        if (event.seatVersion > version) {
          versions.set(event.flightId, event.seatVersion);
          observer.next({ kind: 'event', event });
        }
        return true;
      };

      const load = (): void => {
        ready = false;
        observer.next({ kind: 'syncing' });
        const previousEvents = pending.splice(0);
        const current = new Subscription();
        request = current;
        current.add(view.loadSnapshot().pipe(take(1)).subscribe({
          next: snapshot => {
            versions.clear();
            for (const [flightId, seatVersion] of view.versions(snapshot)) versions.set(flightId, seatVersion);
            observer.next({ kind: 'snapshot', snapshot });
            // Events seen before starting this request are covered by its snapshot.
            // On a filtered list this includes flights absent from the response.
            const stillAhead = previousEvents.some(event => {
              const version = versions.get(event.flightId);
              return version !== undefined && event.seatVersion > version;
            });
            if (stillAhead) {
              observer.next({ kind: 'error', error: new Error('El snapshot está desactualizado.') });
              return;
            }
            ready = true;
            const buffered = pending.splice(0).sort((a, b) => a.seatVersion - b.seatVersion);
            for (const [index, event] of buffered.entries()) {
              if (!apply(event)) {
                pending.push(...buffered.slice(index));
                load();
                return;
              }
            }
          },
          error: error => observer.next({ kind: 'error', error }),
        }));
      };

      const onEvent = (event: RealtimeEvents[Event]): void => {
        if (scopedFlightId !== undefined && event.flightId !== scopedFlightId) return;
        if (!ready) {
          pending.push(event);
        } else if (!apply(event)) {
          pending.push(event);
          load();
        }
      };

      const onConnect = (): void => {
        const attempt = ++generation;
        observer.next({ kind: 'syncing' });
        room.joined ??= this.changeRoom(view.room, 'subscribe');
        void room.joined.then(() => {
          if (generation === attempt && !observer.closed) load();
        }, error => {
          if (generation === attempt && !observer.closed) {
            room.joined = undefined;
            observer.next({ kind: 'error', error });
          }
        });
      };

      const onDisconnect = (): void => {
        generation++;
        request?.unsubscribe();
        pending = [];
        ready = false;
        observer.next({ kind: 'disconnected' });
      };

      this.socket.on(eventName, onEvent);
      this.socket.on('connect', onConnect);
      this.socket.on('disconnect', onDisconnect);
      if (this.socket.connected) onConnect();
      else observer.next({ kind: 'syncing' });

      return () => {
        this.socket.off(eventName, onEvent);
        this.socket.off('connect', onConnect);
        this.socket.off('disconnect', onDisconnect);
        request?.unsubscribe();
        if (--room.users === 0) {
          this.rooms.delete(roomKey);
          if (this.socket.connected) void this.changeRoom(view.room, 'unsubscribe').catch(() => {});
        }
      };
    });
  }

  private async changeRoom(room: RealtimeRoom, action: 'subscribe' | 'unsubscribe'): Promise<void> {
    const event = `${action}:${room.kind}`;
    const args = room.kind === 'flights' ? [] : [{ flightId: room.flightId }];
    const ack: Ack = await this.socket.timeout(ackTimeoutMs).emitWithAck(event, ...args);
    if (!ack.ok) throw new Error(ack.code);
  }
}
