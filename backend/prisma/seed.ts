const { PrismaPg }: typeof import('@prisma/adapter-pg') = require('@prisma/adapter-pg');
const { hash }: typeof import('argon2') = require('argon2');
const { PrismaClient }: typeof import('../src/generated/prisma/client.js') =
  require('../dist/generated/prisma/client.js');

const users = [
  { username: 'cliente1', displayName: 'Cliente 1', role: 'CLIENT', password: 'ClienteDemo1!' },
  { username: 'cliente2', displayName: 'Cliente 2', role: 'CLIENT', password: 'ClienteDemo2!' },
  { username: 'admin', displayName: 'Administrador', role: 'ADMIN', password: 'AdminDemo1!' },
] as const;

const flights = [
  { flightNumber: 'FN101', origin: 'BOG', destination: 'MDE', day: 1, hour: 8, model: 'S', fare: 175_000, status: 'SCHEDULED' },
  { flightNumber: 'FN102', origin: 'MDE', destination: 'BOG', day: 1, hour: 14, model: 'M', fare: 175_000, status: 'SCHEDULED' },
  { flightNumber: 'FN201', origin: 'BOG', destination: 'CTG', day: 2, hour: 9, model: 'M', fare: 235_000, status: 'DELAYED' },
  { flightNumber: 'FN202', origin: 'CTG', destination: 'BOG', day: 2, hour: 16, model: 'S', fare: 235_000, status: 'SCHEDULED' },
  { flightNumber: 'FN301', origin: 'MDE', destination: 'CLO', day: 3, hour: 10, model: 'S', fare: 150_000, status: 'SCHEDULED' },
  { flightNumber: 'FN302', origin: 'CLO', destination: 'MDE', day: 3, hour: 15, model: 'M', fare: 150_000, status: 'SCHEDULED' },
] as const;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL es obligatoria para ejecutar el seed.');
  }

  const now = new Date();
  const todayInBogota = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const midnightInBogota = new Date(`${todayInBogota}T00:00:00-05:00`);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const demoUsers = await Promise.all(users.map(async ({ password, ...user }) => ({
      ...user,
      passwordHash: await hash(password),
    })));

    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(1718386286, 11)`;
      const clients = [];
      for (const user of demoUsers) {
        const saved = await tx.user.upsert({
          where: { username: user.username }, update: {}, create: user,
        });
        if (user.role === 'CLIENT') clients.push(saved);
      }

      const small = await tx.aircraftModel.upsert({
        where: { code: 'S' }, update: {},
        create: { code: 'S', name: 'Aeronave S', rows: 10, seatLetters: 'ABCD' },
      });
      const medium = await tx.aircraftModel.upsert({
        where: { code: 'M' }, update: {},
        create: { code: 'M', name: 'Aeronave M', rows: 20, seatLetters: 'ABCDEF' },
      });

      for (const { day, hour, model, ...data } of flights) {
        const aircraft = model === 'S' ? small : medium;
        const departureAt = new Date(midnightInBogota);
        departureAt.setUTCHours(departureAt.getUTCHours() + day * 24 + hour);
        const arrivalAt = new Date(departureAt);
        arrivalAt.setUTCHours(arrivalAt.getUTCHours() + 1);
        const flight = await tx.flight.upsert({
          where: { flightNumber: data.flightNumber }, update: {},
          create: { ...data, departureAt, arrivalAt, aircraftModelId: aircraft.id },
        });

        const seats = Array.from({ length: aircraft.rows }, (_, index) =>
          Array.from(aircraft.seatLetters, (letter) => ({
            flightId: flight.id, row: index + 1, letter, seatCode: `${index + 1}${letter}`,
          })),
        ).flat();
        await tx.flightSeat.createMany({ data: seats, skipDuplicates: true });

        if (flight.flightNumber !== 'FN101') continue;
        for (let row = 1; row <= 9; row++) {
          const code = `DEMA${String(row).padStart(4, '0')}`;
          if (await tx.booking.findUnique({ where: { code } })) continue;

          const user = clients[(row - 1) % clients.length];
          const bookedSeats = await tx.flightSeat.findMany({
            where: { flightId: flight.id, row, status: 'AVAILABLE' },
            orderBy: { letter: 'asc' },
          });
          if (bookedSeats.length !== 4) {
            throw new Error(`La fila ${row} de ${flight.flightNumber} no tiene cuatro asientos libres.`);
          }
          const seatIds = bookedSeats.map(({ id }) => id);
          const occupied = await tx.flightSeat.updateMany({
            where: { id: { in: seatIds }, status: 'AVAILABLE' },
            data: { status: 'OCCUPIED' },
          });
          if (occupied.count !== bookedSeats.length) {
            throw new Error(`Cambió la disponibilidad de la fila ${row} de ${flight.flightNumber}.`);
          }
          await tx.booking.create({
            data: {
              code,
              user: { connect: { id: user.id } },
              flight: { connect: { id: flight.id } },
              selection: {
                create: { flightId: flight.id, userId: user.id, status: 'CONFIRMED', expiresAt: now },
              },
              seatCount: bookedSeats.length,
              totalAmount: flight.fare * bookedSeats.length,
              cardLast4: '4242',
              seats: {
                create: seatIds.map((seatId, index) => ({
                  seatId,
                  passengerName: `Pasajero de demo ${row}-${index + 1}`,
                })),
              },
            },
          });
        }
      }
    }, { timeout: 30_000 });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
