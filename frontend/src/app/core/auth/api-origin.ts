import { InjectionToken } from '@angular/core';

export const API_ORIGIN = new InjectionToken<string>('FlyNext API origin', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});
