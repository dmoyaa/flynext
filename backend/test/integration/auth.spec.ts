import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { createTestUser } from '../helpers/test-user';

describe('Autenticación REST', () => {
  let app: INestApplication | undefined;
  let prisma: PrismaService;
  const users: string[] = [];

  beforeAll(async () => {
    const database = new URL(process.env.DATABASE_URL ?? '');
    if (database.pathname !== '/flynext_test') {
      throw new Error('Las pruebas de autenticación requieren DATABASE_URL para flynext_test.');
    }
    app = await NestFactory.create(AppModule, { abortOnError: false, logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    if (users.length) {
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      users.length = 0;
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each(['CLIENT', 'ADMIN'] as const)('inicia sesión y devuelve el usuario actual de %s', async role => {
    const { id, username, password } = await createTestUser(prisma, role);
    users.push(id);
    const api = request(app!.getHttpServer());
    const login = await api.post('/api/auth/login').send({ username, password }).expect(200);
    expect(login.body.accessToken).toEqual(expect.any(String));
    expect(login.body.user).toMatchObject({ id: expect.any(String), username, role });
    expect(login.body.user).not.toHaveProperty('passwordHash');
    const me = await api.get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(me.body).toEqual(login.body.user);
  });

  it.each([true, false])('rechaza credenciales incorrectas (usuario existente: %s)', async existing => {
    let username = 'usuario-inexistente-t015';
    if (existing) {
      const user = await createTestUser(prisma, 'CLIENT');
      users.push(user.id);
      username = user.username;
    }
    const response = await request(app!.getHttpServer())
      .post('/api/auth/login').send({ username, password: 'contraseña-incorrecta' }).expect(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it.each(['', 'Bearer invalid.token.value'])('rechaza /me sin un token válido (%s)', async authorization => {
    const response = await request(app!.getHttpServer()).get('/api/auth/me')
      .set('Authorization', authorization).expect(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
