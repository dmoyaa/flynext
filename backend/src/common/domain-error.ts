const statusByCode = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  PAYMENT_REJECTED: 402,
  FORBIDDEN_ROLE: 403,
  NOT_SELECTION_OWNER: 403,
  FLIGHT_NOT_FOUND: 404,
  SEAT_NOT_FOUND: 404,
  SELECTION_NOT_FOUND: 404,
  BOOKING_NOT_FOUND: 404,
  SEAT_UNAVAILABLE: 409,
  FLIGHT_CANCELLED: 409,
  SELECTION_EXPIRED: 409,
  SELECTION_NOT_ACTIVE: 409,
  SEAT_NOT_IN_SELECTION: 409,
  INVALID_FLIGHT_TRANSITION: 409,
  SEAT_LIMIT_EXCEEDED: 422,
  INVALID_PAYMENT_DATA: 422,
} as const;

export type DomainErrorCode = keyof typeof statusByCode;

export class DomainError extends Error {
  readonly status: number;

  constructor(
    readonly code: DomainErrorCode,
    message: string,
    readonly details: Readonly<Record<string, unknown>> = {},
  ) {
    super(message);
    this.name = 'DomainError';
    this.status = statusByCode[code];
  }
}
