import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verify } from 'argon2';
import { DomainError } from '../common/domain-error';
import { PrismaService } from '../prisma/prisma.service';

const publicUser = { id: true, username: true, displayName: true, role: true } as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(username: string, password: string) {
    const account = await this.prisma.user.findUnique({
      where: { username },
      select: { ...publicUser, passwordHash: true },
    });
    if (!account || !await verify(account.passwordHash, password)) {
      throw new DomainError('INVALID_CREDENTIALS', 'Usuario o contraseña incorrectos.');
    }

    const { passwordHash, ...user } = account;
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { accessToken, user };
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    if (!user) {
      throw new DomainError('UNAUTHENTICATED', 'Debes iniciar sesión.');
    }
    return user;
  }
}
