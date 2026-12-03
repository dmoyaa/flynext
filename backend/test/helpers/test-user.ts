import { randomUUID } from 'node:crypto';
import { hash } from 'argon2';
import type { UserRole } from '../../src/generated/prisma/client';
import type { PrismaService } from '../../src/prisma/prisma.service';

export async function createTestUser(prisma: PrismaService, role: UserRole) {
  const password = 'Jest-local-only-1!';
  const user = await prisma.user.create({
    data: {
      username: `jest-${randomUUID()}`,
      displayName: 'Usuario de prueba',
      role,
      passwordHash: await hash(password),
    },
    select: { id: true, username: true },
  });
  return { ...user, password };
}
