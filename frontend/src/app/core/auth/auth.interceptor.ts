import { HttpErrorResponse } from '@angular/common/http';
import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { API_ORIGIN } from './api-origin';
import { AuthService } from './auth.service';

export const bearerInterceptor: HttpInterceptorFn = (request, next) => {
  const origin = new URL(inject(API_ORIGIN)).origin;
  let target: URL;
  try {
    target = new URL(request.url);
  } catch {
    return next(request);
  }
  if (target.origin !== origin || !target.pathname.startsWith('/api/') ||
    target.pathname === '/api/auth/login' || request.headers.has('Authorization')) {
    return next(request);
  }

  const auth = inject(AuthService);
  const token = auth.token();
  if (!token) return next(request);

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({ error: (error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.invalidateSession(token);
      }
    } }),
  );
};
