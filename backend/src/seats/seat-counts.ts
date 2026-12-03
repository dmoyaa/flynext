import type { Prisma } from '../generated/prisma/client';

export async function readSeatCounts(tx: Prisma.TransactionClient, flightId: string) {
  const groups = await tx.flightSeat.groupBy({
    by: ['status'], where: { flightId }, _count: { _all: true },
  });
  const counts = { AVAILABLE: 0, LOCKED: 0, OCCUPIED: 0 };
  for (const group of groups) counts[group.status] = group._count._all;
  const { AVAILABLE: available, LOCKED: locked, OCCUPIED: occupied } = counts;
  return { available, locked, occupied, total: available + locked + occupied };
}
