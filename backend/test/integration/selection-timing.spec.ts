import { expect, it } from '@jest/globals';
import { createUs1Fixture } from '../helpers/us1-fixture';

it('la selección expone expiresAt y serverTime del reloj de la BD (D-66)', async () => {
  const f = await createUs1Fixture();
  try {
    await f.start({ ttl: 60 });
    const { status, body } = await f.lock([f.seatIds[0]], 0);
    expect(status).toBe(200);
    const left = Date.parse(body.expiresAt) - Date.parse(body.serverTime);
    expect(left).toBeGreaterThan(55_000);
    expect(left).toBeLessThanOrEqual(60_000);
    expect((await f.http(`${f.flightPath}/selection`, 'GET', 0)).body).toMatchObject({ expiresAt: body.expiresAt });
  } finally {
    await f.dispose();
  }
});
