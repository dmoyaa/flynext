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

/** Programación diaria generada (D-67): 10 vuelos por día, de hoy a hoy + 7, en las 4 ciudades actuales. */
const SCHEDULE_DAYS = 8;
const DAY_MS = 86_400_000;
const schedule = [
  { slot: 0, origin: 'BOG', destination: 'MDE', minutes: 6 * 60, model: 'M', fare: 175_000 },
  { slot: 1, origin: 'MDE', destination: 'BOG', minutes: 7 * 60 + 30, model: 'S', fare: 175_000 },
  { slot: 2, origin: 'BOG', destination: 'CTG', minutes: 9 * 60, model: 'M', fare: 235_000 },
  { slot: 3, origin: 'CTG', destination: 'BOG', minutes: 10 * 60 + 30, model: 'S', fare: 235_000 },
  { slot: 4, origin: 'BOG', destination: 'CLO', minutes: 12 * 60, model: 'S', fare: 165_000 },
  { slot: 5, origin: 'CLO', destination: 'BOG', minutes: 13 * 60 + 30, model: 'M', fare: 165_000 },
  { slot: 6, origin: 'MDE', destination: 'CTG', minutes: 15 * 60, model: 'S', fare: 195_000 },
  { slot: 7, origin: 'CTG', destination: 'MDE', minutes: 16 * 60 + 30, model: 'M', fare: 195_000 },
  { slot: 8, origin: 'MDE', destination: 'CLO', minutes: 18 * 60, model: 'M', fare: 150_000 },
  { slot: 9, origin: 'CLO', destination: 'MDE', minutes: 20 * 60, model: 'S', fare: 150_000 },
] as const;

const bogotaDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
});

function dayOfYear(isoDate: string): number {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Math.round((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / DAY_MS) + 1;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL es obligatoria para ejecutar el seed.');
  }

  const now = new Date();
  const todayInBogota = bogotaDate.format(now);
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

      const ensureFlight = async (
        data: { flightNumber: string; origin: string; destination: string; fare: number; status: 'SCHEDULED' | 'DELAYED' },
        aircraft: typeof small, departureAt: Date,
      ) => {
        const arrivalAt = new Date(departureAt.getTime() + 60 * 60_000);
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
        return flight;
      };

      for (const { day, hour, model, ...data } of flights) {
        const departureAt = new Date(midnightInBogota.getTime() + day * DAY_MS + hour * 3_600_000);
        const flight = await ensureFlight(data, model === 'S' ? small : medium, departureAt);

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

      for (let offset = 0; offset < SCHEDULE_DAYS; offset++) {
        const dayStart = new Date(midnightInBogota.getTime() + offset * DAY_MS);
        const doy = String(dayOfYear(bogotaDate.format(dayStart))).padStart(3, '0');
        for (const { slot, minutes, model, ...route } of schedule) {
          const departureAt = new Date(dayStart.getTime() + minutes * 60_000);
          if (departureAt <= now) continue;
          await ensureFlight({ ...route, flightNumber: `FN${slot}${doy}`, status: 'SCHEDULED' },
            model === 'S' ? small : medium, departureAt);
        }
      }
    }, { timeout: 60_000 });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
