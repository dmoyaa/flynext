import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { API_ORIGIN } from '../auth/api-origin';
import { AuthService } from '../auth/auth.service';
import { RealtimeClient } from './realtime-client';
import type { ConnectionState } from './realtime-client';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthService);
  private readonly state = signal<ConnectionState>('disconnected');
  private readonly client = new RealtimeClient(
    inject(API_ORIGIN),
    state => this.state.set(state),
    token => this.auth.invalidateSession(token),
  );

  readonly connection = this.state.asReadonly();
  readonly selectionEnded = this.client.selectionEnded;
  readonly watch = this.client.watch.bind(this.client);

  constructor() {
    effect(() => this.client.connect(this.auth.token()));
    inject(DestroyRef).onDestroy(() => this.client.destroy());
  }
}
