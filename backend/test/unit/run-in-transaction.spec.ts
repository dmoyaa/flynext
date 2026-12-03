import { expect, it, jest } from '@jest/globals';
import { PrismaService } from '../../src/prisma/prisma.service';

it('no propaga un fallo de publicación posterior al commit y lo registra (D2)', async () => {
  const error = jest.fn();
  const fake = { $transaction: async (fn: (tx: unknown) => unknown) => fn({}), logger: { error } };
  const committed = { result: 'ok', events: ['evento'] };
  const outcome = await PrismaService.prototype.runInTransaction.call(
    fake as unknown as PrismaService, async () => committed, () => { throw new Error('socket caído'); });
  expect(outcome).toBe(committed);
  expect(error).toHaveBeenCalledTimes(1);
});
