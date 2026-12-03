import { describe, expect, it } from '@jest/globals';
import { getFlightAvailability } from '../../src/flights/display-status';

describe('estado visible del vuelo (D-48)', () => {
  it.each([
    ['CANCELLED', 0, { displayStatus: 'CANCELLED', soldOut: true }],
    ['CANCELLED', 1, { displayStatus: 'CANCELLED', soldOut: false }],
    ['DELAYED', 0, { displayStatus: 'SOLD_OUT', soldOut: true }],
    ['DELAYED', 1, { displayStatus: 'DELAYED', soldOut: false }],
    ['SCHEDULED', 0, { displayStatus: 'SOLD_OUT', soldOut: true }],
    ['SCHEDULED', 1, { displayStatus: 'SCHEDULED', soldOut: false }],
  ] as const)('deriva %s con %s asientos disponibles', (status, available, expected) => {
    expect(getFlightAvailability(status, available)).toEqual(expected);
  });
});
