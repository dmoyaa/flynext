import { expect, it } from '@jest/globals';
import { concurrentRequests } from '../helpers/concurrent-requests';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('concede exactamente un bloqueo entre diez clientes y conserva I1 e I3', async () => {
  const fixture = await createUs1Fixture(Array.from({ length: 10 }, () => 'CLIENT'));
  try {
    await fixture.start();
    const [seatId] = fixture.seatIds;
    const responses = await concurrentRequests(fixture.url, fixture.tokens.map((_, index) => ({
      path: `${fixture.selectionPath}/seats`, method: 'POST', headers: fixture.authorization(index),
      body: { seatIds: [seatId] },
    })));
    const winners = responses.filter(({ status }) => status === 200);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, ...Array(9).fill(409)]);
    for (const response of responses.filter(({ status }) => status === 409)) {
      expect(response.body).toMatchObject({ error: { code: 'SEAT_UNAVAILABLE', details: { unavailableSeatIds: [seatId] } } });
    }
    const active = await fixture.prisma.selection.findMany({ where: { flightId: fixture.flight.id, status: 'ACTIVE' } });
    expect(active).toHaveLength(1);
    const locked = await fixture.prisma.flightSeat.findUniqueOrThrow({ where: { id: seatId } });
    expect(winners[0].body).toMatchObject({ id: active[0].id, seatIds: [seatId] });
    expect(locked).toMatchObject({ status: 'LOCKED', selectionId: active[0].id, lockedByUserId: active[0].userId });
    const map = await fixture.http(`${fixture.flightPath}/seats`);
    expect(map.status).toBe(200);
    expect(map.body).toMatchObject({
      counts: { available: fixture.seatIds.length - 1, locked: 1, occupied: 0, total: fixture.seatIds.length },
    });
  } finally {
    await fixture.dispose();
  }
});
