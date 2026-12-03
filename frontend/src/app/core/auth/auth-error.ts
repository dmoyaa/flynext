import { HttpErrorResponse } from '@angular/common/http';

export class AuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: Readonly<Record<string, unknown>> = {},
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export function mapAuthError(error: unknown): AuthError {
  if (error instanceof HttpErrorResponse) {
    const payload = error.error?.error;
    if (typeof payload?.code === 'string' && typeof payload.message === 'string') {
      const { code, message, details } = payload;
      return new AuthError(code, message,
        details && typeof details === 'object' && !Array.isArray(details) ? details : {});
    }
    if (error.status === 0) {
      return new AuthError('CONNECTION_ERROR', 'No se pudo conectar con FlyNext. Intenta de nuevo.');
    }
  }
  return new AuthError('REQUEST_FAILED', 'No se pudo completar la solicitud. Intenta de nuevo.');
}
