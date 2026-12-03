import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';
import type { UserRole } from './auth.service';

export function safeReturnUrl(value: string | null | undefined): string {
  if (!value?.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(value) ||
    /^\/(?:\/|%2f|%5c)/i.test(value) || /^\/login(?:[/?#;]|$)/.test(value)) {
    return '/';
  }
  return value;
}

export function requireRole(...roles: UserRole[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const login = router.createUrlTree(['/login'], { queryParams: { returnUrl: safeReturnUrl(state.url) } });

    return auth.currentUser().pipe(
      map(user => {
        if (!user) return login;
        return roles.length === 0 || roles.includes(user.role) ? true : router.createUrlTree(['/']);
      }),
      catchError(() => of(login)),
    );
  };
}

export const authGuard = requireRole();
