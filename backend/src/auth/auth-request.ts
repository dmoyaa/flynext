import type { UserRole } from '../generated/prisma/client';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

export interface AuthRequest {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

export interface AuthenticatedRequest extends AuthRequest {
  user: AuthenticatedUser;
}
