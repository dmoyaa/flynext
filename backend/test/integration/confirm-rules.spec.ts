import { afterEach, beforeEach, expect, it } from '@jest/globals';
import { captureTestLogger, confirm, confirmationBody } from '../helpers/confirmation-fixture';
import { createUs1Fixture } from '../helpers/us1-fixture';

let fixture: Awaited<ReturnType<typeof createUs1Fixture>> | undefined;
let captured: ReturnType<typeof captureTestLogger>;

beforeEach(async () => {
  fixture = await createUs1Fixture();
  captured = captureTestLogger();
  await fixture.start({ logger: captured.logger });
});
afterEach(async () => {
  await fixture?.dispose();
  fixture = undefined;
});

async function assertUnchanged(selectionId: string, ids: string[]) {
  const f = fixture!;
  expect(await f.prisma.booking.count({ where: { selectionId } })).toBe(0);
  expect(await f.prisma.selection.findUnique({ where: { id: selectionId } })).toMatchObject({ status: 'ACTIVE' });
  expect(await f.prisma.flightSeat.count({
    where: { id: { in: ids }, status: 'LOCKED', selectionId },
  })).toBe(ids.length);
}

it('ocupa todos los asientos, calcula el importe y guarda solo cardLast4', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  const request = confirmationBody(ids);
  const response = await confirm(f, selection.id, request);
  expect(response).toMatchObject({
    status: 201,
    body: {
      code: expect.stringMatching(/^[0-9A-HJKMNP-TV-Z]{8}$/),
      flight: { id: f.flight.id }, seatCount: 2, totalAmount: f.flight.fare * 2,
      currency: 'COP', cardLast4: '1111',
      seats: [
        { seatCode: '1A', passengerName: request.passengers[0].name },
        { seatCode: '1B', passengerName: request.passengers[1].name },
      ],
    },
  });
  const rows = await f.prisma.booking.findMany({ where: { selectionId: selection.id }, include: { seats: true } });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ cardLast4: '1111', totalAmount: f.flight.fare * 2, seatCount: 2 });
  expect(await f.prisma.flightSeat.count({ where: {
    id: { in: ids }, status: 'OCCUPIED', selectionId: null, lockedByUserId: null, lockExpiresAt: null,
  } })).toBe(2);
  for (const output of [JSON.stringify(rows), JSON.stringify(response.body), captured.entries.join('\n')]) {
    expect(output).not.toContain(request.payment.cardNumber);
    expect(output).not.toContain(request.payment.cardNumber.replace(/\s/g, ''));
  }
});

it('permite leer el boleto al dueño y lo deniega a otro cliente', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 1);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  const created = await confirm(f, selection.id, confirmationBody(ids));
  expect(created.status).toBe(201);
  const code = (created.body as { code: string }).code;
  expect(await f.http(`/api/bookings/${code}`, 'GET', 0)).toEqual({ status: 200, body: created.body });
  expect((await f.http(`/api/bookings/${code}`, 'GET', 1)).status).toBe(403);
  await f.prisma.flight.update({
    where: { id: f.flight.id }, data: { status: 'DELAYED', seatVersion: { increment: 1 } },
  });
  expect(await confirm(f, selection.id, confirmationBody(ids))).toEqual({ status: 200, body: created.body });
  expect(await f.http(`/api/bookings/${code}`, 'GET', 0)).toEqual({ status: 200, body: created.body });
});

it('expira una selección vencida al confirmar y no crea una reserva', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() - 1000));
  expect(await confirm(f, selection.id, confirmationBody(ids))).toMatchObject({
    status: 409, body: { error: { code: 'SELECTION_EXPIRED' } },
  });
  expect(await f.prisma.booking.count({ where: { selectionId: selection.id } })).toBe(0);
  expect(await f.prisma.selection.findUnique({ where: { id: selection.id } })).toMatchObject({ status: 'EXPIRED' });
  expect(await f.prisma.flightSeat.count({ where: { id: { in: ids }, status: 'AVAILABLE', selectionId: null } })).toBe(ids.length);
});

it.each([
  ['4111111111111112', 422, 'INVALID_PAYMENT_DATA'],
  ['4000 0000 0000 0002', 402, 'PAYMENT_REJECTED'],
] as const)('rechaza el pago de prueba %s sin alterar el bloqueo', async (cardNumber, status, code) => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  const request = confirmationBody(ids);
  request.payment.cardNumber = cardNumber;
  expect(await confirm(f, selection.id, request)).toMatchObject({ status, body: { error: { code } } });
  await assertUnchanged(selection.id, ids);
});

it('rechaza a otro cliente y conserva la selección del dueño', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  expect(await confirm(f, selection.id, confirmationBody(ids), 1)).toMatchObject({
    status: 403, body: { error: { code: 'NOT_SELECTION_OWNER' } },
  });
  await assertUnchanged(selection.id, ids);
});

it('rechaza la confirmación de un vuelo cancelado', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  await f.prisma.flight.update({ where: { id: f.flight.id }, data: { status: 'CANCELLED' } });
  expect(await confirm(f, selection.id, confirmationBody(ids))).toMatchObject({
    status: 409, body: { error: { code: 'FLIGHT_CANCELLED' } },
  });
  expect(await f.prisma.booking.count({ where: { selectionId: selection.id } })).toBe(0);
});

it('rechaza pasajeros que no cubren los asientos bloqueados', async () => {
  const f = fixture!;
  const ids = f.seatIds.slice(0, 2);
  const selection = await f.seedLock(0, ids, new Date(Date.now() + 30_000));
  expect(await confirm(f, selection.id, confirmationBody(ids.slice(0, 1)))).toMatchObject({
    status: 400, body: { error: { code: 'VALIDATION_ERROR' } },
  });
  await assertUnchanged(selection.id, ids);
});
