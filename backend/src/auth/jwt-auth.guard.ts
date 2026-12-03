import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DomainError } from '../common/domain-error';
import type { AuthRequest, AuthenticatedUser } from './auth-request';

async function authenticate(jwt: JwtService, request: AuthRequest): Promise<AuthenticatedUser | undefined> {
  const token = /^Bearer ([^\s]+)$/i.exec(request.headers.authorization ?? '')?.[1];
  if (!token) return;

  try {
    const { sub, role } = await jwt.verifyAsync<{ sub?: unknown; role?: unknown }>(token);
    if (typeof sub === 'string' && sub.length > 0 && (role === 'CLIENT' || role === 'ADMIN')) {
      return { id: sub, role };
    }
  } catch {
    return undefined;
  }
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const user = await authenticate(this.jwt, request);
    if (!user) {
      throw new DomainError('UNAUTHENTICATED', 'Debes iniciar sesión.');
    }
    request.user = user;
    return true;
  }
}

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.user = await authenticate(this.jwt, request);
    return true;
  }
}
