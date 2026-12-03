import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DomainError } from '../common/domain-error';
import type { UserRole } from '../generated/prisma/client';
import type { AuthRequest } from './auth-request';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;

    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (!user) {
      throw new DomainError('UNAUTHENTICATED', 'Debes iniciar sesión.');
    }
    if (!roles.includes(user.role)) {
      throw new DomainError('FORBIDDEN_ROLE', 'No tienes permiso para realizar esta acción.');
    }
    return true;
  }
}
