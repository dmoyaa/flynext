import { expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('E4 devuelve el vuelo público con aeronave, tarifa en COP y estado visible', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    await f.prisma.flight.update({ where: { id: f.flight.id }, data: { status: 'DELAYED' } });
    await f.seedLock(0, [f.seatIds[0]], new Date(Date.now() + 60_000));
    expect(await f.http(f.flightPath)).toMatchObject({
      status: 200,
      body: {
        id: f.flight.id,
        flightNumber: f.flight.flightNumber,
        origin: 'BOG',
        destination: 'MDE',
        departureAt: f.flight.departureAt.toISOString(),
        arrivalAt: f.flight.arrivalAt.toISOString(),
        fare: f.flight.fare,
        currency: 'COP',
        status: 'DELAYED',
        soldOut: false,
        displayStatus: 'DELAYED',
        availableSeats: f.seatIds.length - 1,
        seatVersion: f.flight.seatVersion,
        aircraft: { code: expect.any(String), rows: 2, seatLetters: 'ABCD' },
      },
    });
  } finally {
    await f.dispose();
  }
});

it('E5 devuelve conteos y distingue asientos propios sin exponer el vencimiento', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    const [mine, theirs, occupied] = f.seatIds;
    const expiresAt = new Date(Date.now() + 60_000);
    await f.seedLock(0, [mine], expiresAt);
    await f.seedLock(1, [theirs], expiresAt);
    await f.prisma.flightSeat.update({ where: { id: occupied }, data: { status: 'OCCUPIED' } });
    const path = `${f.flightPath}/seats`;
    expect(await f.http(path)).toMatchObject({
      status: 200,
      body: {
        flightId: f.flight.id,
        counts: { available: f.seatIds.length - 3, locked: 2, occupied: 1, total: f.seatIds.length },
        seats: expect.arrayContaining([
          expect.objectContaining({ id: mine, status: 'LOCKED', mine: false }),
          expect.objectContaining({ id: theirs, status: 'LOCKED', mine: false }),
          expect.objectContaining({ id: occupied, status: 'OCCUPIED', mine: false }),
        ]),
      },
    });
    expect(await f.http(path, 'GET', 0)).toMatchObject({
      status: 200,
      body: {
        seats: expect.arrayContaining([
          { id: mine, seatCode: '1A', row: 1, letter: 'A', status: 'LOCKED', mine: true },
          { id: theirs, seatCode: '1B', row: 1, letter: 'B', status: 'LOCKED', mine: false },
          { id: occupied, seatCode: '1C', row: 1, letter: 'C', status: 'OCCUPIED', mine: false },
        ]),
      },
    });
  } finally {
    await f.dispose();
  }
});
