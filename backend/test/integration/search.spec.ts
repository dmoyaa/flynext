import { expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('filtra por el día en Bogotá y devuelve las salidas en orden', async () => {
  const f = await createUs1Fixture();
  const flightIds: string[] = [];
  try {
    await f.start();
    const examples = [
      ['last', '2099-06-16T04:59:59.999Z', 'BOG', 'MDE'],
      ['before', '2099-06-15T04:59:59.999Z', 'BOG', 'MDE'],
      ['first', '2099-06-15T05:00:00.000Z', 'BOG', 'MDE'],
      ['after', '2099-06-16T05:00:00.000Z', 'BOG', 'MDE'],
      ['other-origin', '2099-06-15T15:00:00.000Z', 'CLO', 'MDE'],
      ['other-destination', '2099-06-15T16:00:00.000Z', 'BOG', 'CTG'],
      ['middle', '2099-06-15T18:00:00.000Z', 'BOG', 'MDE'],
    ];
    const flights = await f.prisma.flight.createManyAndReturn({
      data: examples.map(([name, departure, origin, destination]) => ({
        flightNumber: `${f.flight.flightNumber}-${name}`,
        aircraftModelId: f.flight.aircraftModelId, fare: f.flight.fare, origin, destination,
        departureAt: new Date(departure), arrivalAt: new Date(Date.parse(departure) + 60 * 60 * 1000),
      })),
      select: { id: true, flightNumber: true, departureAt: true },
    });
    flightIds.push(...flights.map(flight => flight.id));

    const response = await f.http('/api/flights?origin=BOG&destination=MDE&date=2099-06-15');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject(['first', 'middle', 'last'].map(name => {
      const flight = flights.find(candidate => candidate.flightNumber.endsWith(`-${name}`))!;
      return { id: flight.id, origin: 'BOG', destination: 'MDE', departureAt: flight.departureAt.toISOString(), currency: 'COP' };
    }));
  } finally {
    try {
      await f.prisma.flight.deleteMany({ where: { id: { in: flightIds } } });
    } finally {
      await f.dispose();
    }
  }
});

it('devuelve una lista vacía y rechaza una fecha de calendario inválida', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start();
    expect(await f.http('/api/flights?origin=BOG&destination=MDE&date=2099-06-14')).toEqual({ status: 200, body: [] });
    expect(await f.http('/api/flights?origin=BOG&destination=MDE&date=2099-02-29')).toMatchObject({
      status: 400, body: { error: { code: 'VALIDATION_ERROR' } },
    });
  } finally {
    await f.dispose();
  }
});
