import { expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

const bogotaDate = (date: Date) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date);

it('resume los vuelos por estado, con filtro opcional, solo para administradores (D-69)', async () => {
  const f = await createUs1Fixture(['CLIENT', 'CLIENT', 'ADMIN']);
  try {
    await f.start();
    const all = '/api/flights/summary';
    const filter = new URLSearchParams({
      origin: f.flight.origin, destination: f.flight.destination, date: bogotaDate(f.flight.departureAt),
    });
    const filtered = `${all}?${filter}`;
    expect((await f.http(all)).status).toBe(401);
    expect(await f.http(all, 'GET', 0)).toMatchObject({ status: 403, body: { error: { code: 'FORBIDDEN_ROLE' } } });
    expect((await f.http(`${all}?date=2026-13-40`, 'GET', 2)).status).toBe(400);

    const general = await f.http(all, 'GET', 2);
    expect(general.status).toBe(200);
    const { byStatus } = general.body;
    expect(general.body.total).toBe(byStatus.SCHEDULED + byStatus.DELAYED + byStatus.CANCELLED);
    const before = (await f.http(filtered, 'GET', 2)).body;
    expect(before.total).toBeGreaterThanOrEqual(1);
    expect(before.total).toBeLessThanOrEqual(general.body.total);

    expect((await f.http(`${f.flightPath}/status`, 'PATCH', 2, { status: 'DELAYED' })).status).toBe(200);
    await f.prisma.flightSeat.updateMany({ where: { flightId: f.flight.id }, data: { status: 'OCCUPIED' } });
    expect((await f.http(filtered, 'GET', 2)).body).toEqual({
      total: before.total,
      soldOut: before.soldOut + 1,
      byStatus: {
        SCHEDULED: before.byStatus.SCHEDULED - 1,
        DELAYED: before.byStatus.DELAYED + 1,
        CANCELLED: before.byStatus.CANCELLED,
      },
    });
  } finally {
    await f.dispose();
  }
});
