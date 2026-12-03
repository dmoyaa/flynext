import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication, LoggerService } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';
import { PrismaClient } from '../../src/generated/prisma/client';
import type { UserRole } from '../../src/generated/prisma/client';
import { concurrentRequests } from './concurrent-requests';

export async function createUs1Fixture(roles: UserRole[] = ['CLIENT', 'CLIENT']) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || new URL(connectionString).pathname !== '/flynext_test') {
    throw new Error('Las pruebas de US1 requieren flynext_test.');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const marker = randomUUID();
  const codes = ['1A', '1B', '1C', '1D', '2A', '2B'];
  const { flight, users } = await prisma.$transaction(async tx => {
    const flight = await tx.flight.create({
      data: {
        flightNumber: `US1-${marker}`, origin: 'BOG', destination: 'MDE', fare: 120_000,
        departureAt: new Date('2099-01-01T13:00:00Z'),
        arrivalAt: new Date('2099-01-01T14:00:00Z'),
        aircraftModel: { create: { code: `US1-${marker}`, name: 'Prueba US1', rows: 2, seatLetters: 'ABCD' } },
        seats: { create: codes.map(code => ({ seatCode: code, row: Number(code[0]), letter: code[1] })) },
      },
      include: { seats: { orderBy: { seatCode: 'asc' } } },
    });
    const users = await tx.user.createManyAndReturn({
      data: roles.map((role, index) => ({
        username: `us1-${marker}-${index}`, displayName: 'Prueba US1', role, passwordHash: 'fixture-no-login',
      })),
    });
    return { flight, users: users.sort((a, b) => a.username.localeCompare(b.username)) };
  }).catch(async error => {
    await prisma.$disconnect();
    throw error;
  });

  const jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: 60 } });
  const tokens = users.map(user => jwt.sign({ sub: user.id, role: user.role }));
  const flightPath = `/api/flights/${flight.id}`;
  const selectionPath = `${flightPath}/selection`;
  const seatIds = flight.seats.map(seat => seat.id);
  let app: INestApplication | undefined;
  let url: string;

  async function start(options: { ttl?: number; sweep?: number; logger?: LoggerService } = {}) {
    const previousTtl = process.env.LOCK_TTL_SECONDS;
    const previousSweep = process.env.SWEEP_INTERVAL_MS;
    process.env.LOCK_TTL_SECONDS = String(options.ttl ?? 30);
    process.env.SWEEP_INTERVAL_MS = String(options.sweep ?? 60_000);
    try {
      app = await NestFactory.create(AppModule, { abortOnError: false, logger: options.logger ?? false });
      configureApp(app);
      await app.listen(0, '127.0.0.1');
      url = await app.getUrl();
    } finally {
      if (previousTtl === undefined) delete process.env.LOCK_TTL_SECONDS;
      else process.env.LOCK_TTL_SECONDS = previousTtl;
      if (previousSweep === undefined) delete process.env.SWEEP_INTERVAL_MS;
      else process.env.SWEEP_INTERVAL_MS = previousSweep;
    }
  }

  function authorization(userIndex?: number) {
    return userIndex === undefined ? undefined : { Authorization: `Bearer ${tokens[userIndex]}` };
  }

  async function http(path: string, method = 'GET', userIndex?: number, body?: unknown) {
    const [response] = await concurrentRequests(url, [{ path, method, headers: authorization(userIndex), body }]);
    return response;
  }

  async function seedLock(userIndex: number, ids: string[], expiresAt: Date) {
    const userId = users[userIndex].id;
    return prisma.$transaction(async tx => {
      const selection = await tx.selection.create({ data: { flightId: flight.id, userId, expiresAt } });
      await tx.flightSeat.updateMany({
        where: { flightId: flight.id, id: { in: ids } },
        data: { status: 'LOCKED', selectionId: selection.id, lockedByUserId: userId, lockExpiresAt: expiresAt },
      });
      return selection;
    });
  }

  async function dispose() {
    try {
      await app?.close();
    } finally {
      try {
        await prisma.$transaction([
          prisma.bookingSeat.deleteMany({ where: { booking: { flightId: flight.id } } }),
          prisma.booking.deleteMany({ where: { flightId: flight.id } }),
          prisma.flightSeat.deleteMany({ where: { flightId: flight.id } }),
          prisma.selection.deleteMany({ where: { flightId: flight.id } }),
          prisma.flight.delete({ where: { id: flight.id } }),
          prisma.aircraftModel.delete({ where: { id: flight.aircraftModelId } }),
          prisma.user.deleteMany({ where: { id: { in: users.map(user => user.id) } } }),
        ]);
      } finally {
        await prisma.$disconnect();
      }
    }
  }

  return {
    prisma, flight, flightPath, selectionPath, seatIds, users, tokens,
    get url() { return url; }, start, dispose, authorization, http, seedLock,
    lock: (ids: string[], userIndex?: number) => http(`${selectionPath}/seats`, 'POST', userIndex, { seatIds: ids }),
    releaseSeat: (id: string, userIndex: number) => http(`${selectionPath}/seats/${id}`, 'DELETE', userIndex),
    releaseAll: (userIndex: number) => http(selectionPath, 'DELETE', userIndex),
  };
}

export async function waitForUs1(condition: () => boolean | Promise<boolean>, description: string) {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error(`No se observó ${description}.`);
}
