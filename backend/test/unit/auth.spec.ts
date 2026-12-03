import 'reflect-metadata';
import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from '@jest/globals';
import { JwtAuthGuard } from '../../src/auth/jwt-auth.guard';
import { RolesGuard } from '../../src/auth/roles.guard';
import { Roles } from '../../src/auth/roles.decorator';

function requestContext(request: object, handler = () => {}): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const handler = () => {};
  Reflect.decorate([Roles('ADMIN')], { handler }, 'handler', { value: handler });

  it('permite una ruta sin restricción de rol', () => {
    expect(guard.canActivate(requestContext({}))).toBe(true);
  });

  it('permite el rol requerido', () => {
    expect(guard.canActivate(requestContext({ user: { role: 'ADMIN' } }, handler))).toBe(true);
  });

  it('rechaza un rol distinto', async () => {
    await expect(async () => guard.canActivate(
      requestContext({ user: { role: 'CLIENT' } }, handler),
    )).rejects.toMatchObject({ code: 'FORBIDDEN_ROLE' });
  });
});

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: 'test-only-auth-signing-key' });
  const guard = new JwtAuthGuard(jwt);

  it('adjunta al usuario autenticado cuando el token es válido', async () => {
    const token = await jwt.signAsync({ sub: 'demo-user', role: 'CLIENT' });
    const request = { headers: { authorization: `Bearer ${token}` } };
    expect(await guard.canActivate(requestContext(request))).toBe(true);
    expect(request).toMatchObject({ user: { id: 'demo-user', role: 'CLIENT' } });
  });

  it.each(['', 'Bearer invalid.token.value'])('rechaza una autorización inválida (%s)', async authorization => {
    await expect(async () => guard.canActivate(requestContext({
      headers: { authorization },
    }))).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});
