import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { testDatabaseUrl } from './test-database';

const backendRequire = createRequire(resolve(__dirname, '../../backend/package.json'));

export async function createReservationFixture(roles: ('CLIENT' | 'ADMIN')[] = ['CLIENT', 'CLIENT']) {
  const { PrismaPg }: typeof import('@prisma/adapter-pg') = backendRequire('@prisma/adapter-pg');
  const { PrismaClient }: typeof import('../../backend/src/generated/prisma/client.js') =
    backendRequire('./dist/generated/prisma/client.js');
  const { hash }: typeof import('argon2') = backendRequire('argon2');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: testDatabaseUrl() }) });
  const marker = randomUUID();
  const password = 'FlyNext-demo-E2E!';
  const localDay = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const midnight = new Date(`${localDay}T00:00:00Z`);
  midnight.setUTCDate(midnight.getUTCDate() + 1);
  const date = midnight.toISOString().slice(0, 10);

  try {
    const passwordHash = await hash(password);
    const { flight, users } = await prisma.$transaction(async tx => {
      const users = await tx.user.createManyAndReturn({
        data: roles.map((role, index) => {
          const displayName = 'ABCD'[index];
          return { username: `e2e-${displayName}-${marker}`, displayName, role, passwordHash };
        }),
        select: { id: true, username: true },
      });
      const flight = await tx.flight.create({
        data: {
          flightNumber: `E2E-${marker}`, origin: 'BOG', destination: 'MDE', fare: 185_000,
          departureAt: new Date(`${date}T13:00:00Z`), arrivalAt: new Date(`${date}T14:00:00Z`),
          aircraftModel: { create: { code: `E2E-${marker}`, name: 'Aeronave de prueba', rows: 1, seatLetters: 'ABCD' } },
          seats: { create: Array.from('ABCD', letter => ({ row: 1, letter, seatCode: `1${letter}` })) },
        },
        select: { id: true, flightNumber: true, aircraftModelId: true },
      });
      return { flight, users };
    });

    return {
      flight, users, date, password,
      async close() {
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
      },
    };
  } catch (error) {
    await prisma.$disconnect();
    throw error;
  }
}
