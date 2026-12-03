import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, map, of, throwError } from 'rxjs';
import type { Observable } from 'rxjs';
import { API_ORIGIN } from './api-origin';
import { AuthError, mapAuthError } from './auth-error';

export type UserRole = 'CLIENT' | 'ADMIN';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
}

interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

const tokenKey = 'flynext.accessToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(API_ORIGIN);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly tokenState = signal(this.readToken());
  private readonly userState = signal<AuthUser | null>(null);

  readonly token = this.tokenState.asReadonly();
  readonly user = this.userState.asReadonly();

  login(username: string, password: string): Observable<AuthUser> {
    return this.http.post<LoginResponse>(new URL('/api/auth/login', this.origin).href, { username, password }).pipe(
      map(({ accessToken, user }) => {
        this.storeToken(accessToken);
        this.tokenState.set(accessToken);
        this.userState.set(user);
        return user;
      }),
      catchError(error => throwError(() => mapAuthError(error))),
    );
  }

  currentUser(): Observable<AuthUser | null> {
    const token = this.token();
    if (!token) return of(null);
    const user = this.user();
    if (user) return of(user);

    return this.http.get<AuthUser>(new URL('/api/auth/me', this.origin).href).pipe(
      map(user => {
        if (this.token() !== token) return this.user();
        this.userState.set(user);
        return user;
      }),
      catchError(error => {
        const authError = mapAuthError(error);
        if (authError.code !== 'UNAUTHENTICATED') return throwError(() => authError);
        if (this.token() !== token) return of(this.user());
        this.logout();
        return of(null);
      }),
    );
  }

  logout(): void {
    this.storeToken(null);
    this.tokenState.set(null);
    this.userState.set(null);
  }

  invalidateSession(token: string): void {
    if (this.token() === token) this.logout();
  }

  private readToken(): string | null {
    try {
      return this.window?.sessionStorage.getItem(tokenKey) || null;
    } catch {
      return null;
    }
  }

  private storeToken(token: string | null): void {
    try {
      if (token) {
        this.window?.sessionStorage.setItem(tokenKey, token);
      } else {
        this.window?.sessionStorage.removeItem(tokenKey);
      }
    } catch {
      // The current tab can still use the in-memory session.
    }
  }
}
