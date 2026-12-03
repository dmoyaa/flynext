# Contrato REST — 001 Flight Reservation Realtime

> PL-5b (APR-026). Base: `/api`. JSON. Autenticación: `Authorization: Bearer <JWT>`.
> Todas las mutaciones de estado van por REST; la difusión se hace por Socket.IO después del commit (R2).

## Formato de error
`{ "error": { "code": "<CODIGO_DOMINIO>", "message": "<texto para el usuario>", "details": { … } } }`

| HTTP | Código de dominio | Uso |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Formato de entrada inválido |
| 401 | `UNAUTHENTICATED` / `INVALID_CREDENTIALS` | Sin token o token inválido / login fallido |
| 402 | `PAYMENT_REJECTED` | Tarjeta de rechazo simulada (D-47) |
| 403 | `FORBIDDEN_ROLE` / `NOT_SELECTION_OWNER` | Rol no permitido (p. ej. el admin intenta comprar) / no es el dueño |
| 404 | `FLIGHT_NOT_FOUND` / `SEAT_NOT_FOUND` / `SELECTION_NOT_FOUND` / `BOOKING_NOT_FOUND` | — |
| 409 | `SEAT_UNAVAILABLE` (`details.unavailableSeatIds`) / `FLIGHT_CANCELLED` / `SELECTION_EXPIRED` / `SELECTION_NOT_ACTIVE` / `SEAT_NOT_IN_SELECTION` / `INVALID_FLIGHT_TRANSITION` | Conflictos de estado y concurrencia |
| 422 | `SEAT_LIMIT_EXCEEDED` (`details.max`) / `INVALID_PAYMENT_DATA` (`details.fields`) | Reglas de negocio |

## Endpoints

| # | Método y ruta | Rol | Request | Respuesta OK | Errores | Ref. |
|---|---|---|---|---|---|---|
| E1 | `POST /api/auth/login` | Público | `{ username, password }` | 200 `{ accessToken, user: { id, username, displayName, role } }` | 400, 401 | FR-001 |
| E2 | `GET /api/auth/me` | CLIENT, ADMIN | — | 200 `user` | 401 | FR-001 |
| E3 | `GET /api/flights?origin=&destination=&date=YYYY-MM-DD` | Público | `date` interpretada en `America/Bogota` (D-45) | 200 `FlightSummary[]` (vacío si no hay resultados) | 400 | FR-004, FR-005, AC-020, AC-021 |
| E4 | `GET /api/flights/:id` | Público | — | 200 `FlightSummary` + `aircraft: { code, rows, seatLetters }` | 404 | FR-005, FR-009 |
| E5 | `GET /api/flights/:id/seats` | Público (con token: marca los propios) | — | 200 `SeatMap` | 404 | FR-009, FR-015, FR-027 |
| E6 | `GET /api/flights/:id/selection` | CLIENT | — | 200 `Selection` o 404 si no hay selección activa | 401, 403, 404 | FR-013 |
| E7 | `POST /api/flights/:id/selection/seats` | CLIENT | `{ seatIds: string[] }` (se añaden a la selección activa o crean una; todo o nada) | 200 `Selection` | 401, 403, 404, 409 `SEAT_UNAVAILABLE`/`FLIGHT_CANCELLED`, 422 `SEAT_LIMIT_EXCEEDED` | FR-010, FR-011, FR-014, AC-003, AC-006 a AC-010 |
| E8 | `DELETE /api/flights/:id/selection/seats/:seatId` | CLIENT | — | 200 `Selection` (o 204 si queda vacía → RELEASED) | 401, 403, 404, 409 `SEAT_NOT_IN_SELECTION` | FR-013, AC-005 |
| E9 | `DELETE /api/flights/:id/selection` | CLIENT | — | 204 | 401, 403, 404 | FR-013 |
| E10 | `POST /api/selections/:selectionId/confirm` | CLIENT (dueño) | `{ passengers: [{ seatId, name }], payment: { cardNumber, expiry: "MM/AA", cvv, holderName } }` | 201 `Ticket`; **200 con el mismo `Ticket`** si ya estaba CONFIRMED (idempotente) | 400, 401, 402, 403 `NOT_SELECTION_OWNER`, 404, 409 `SELECTION_EXPIRED`/`SELECTION_NOT_ACTIVE`/`FLIGHT_CANCELLED`, 422 `INVALID_PAYMENT_DATA` | FR-017 a FR-023, AC-011 a AC-019 |
| E11 | `GET /api/bookings/:code` | CLIENT (dueño) | — | 200 `Ticket` | 401, 403, 404 | FR-023 |
| E12 | `GET /api/flights/:id/occupancy` | CLIENT, ADMIN | — | 200 `Occupancy` | 401, 404 | FR-024, FR-025, AC-026, AC-029 |
| E13 | `PATCH /api/flights/:id/status` | ADMIN | `{ status: "SCHEDULED" \| "DELAYED" \| "CANCELLED" }` | 200 `FlightSummary` | 400, 401, 403, 404, 409 `INVALID_FLIGHT_TRANSITION` (desde CANCELLED) | FR-008, AC-024, AC-025, D-27 |
| E14 | `GET /api/health` | Público | — | 200 `{ status: "ok" }` | — | NFR-005 |
| E15 | `GET /api/flights/:id/status` | ADMIN | — | 200 `{ activeSelections }` (vista previa de la cancelación) | 401, 403, 404 | AC-025, T054, D-62 |
| E16 | `GET /api/flights/summary?origin&destination&date` (filtros opcionales) | ADMIN | — | 200 `{ total, byStatus: { SCHEDULED, DELAYED, CANCELLED }, soldOut }` (incluye vuelos ya salidos) | 400, 401, 403 | D-69 |

**Logout (FR-001):** el JWT no tiene estado en el servidor. El cliente descarta el token y cierra el socket.

## Modelos de respuesta

- **FlightSummary:** `{ id, flightNumber, origin, destination, departureAt, arrivalAt, fare, currency: "COP", status, soldOut, displayStatus, availableSeats, seatVersion }`. Fechas en ISO-8601 UTC; `displayStatus` según D-48.
- **SeatMap:** `{ flightId, seatVersion, seats: [{ id, seatCode, row, letter, status, mine }], counts: { available, locked, occupied, total } }`. `mine` es `true` solo para los asientos bloqueados por el usuario del token (FR-015). **No incluye la hora de expiración**: no hay cuenta regresiva (D-28).
- **Selection:** `{ id, flightId, status, seatIds, expiresAt, serverTime }`. `serverTime` es `clock_timestamp()` de la BD al responder; el cliente lo usa para corregir el desfase de su reloj en el contador (D-66).
- **Occupancy:** `{ flightId, seatVersion, counts: { available, locked, occupied, total }, displayStatus }`. Invariante I1.
- **Ticket:** `{ code, flight: FlightSummary, seats: [{ seatCode, passengerName }], seatCount, totalAmount, currency: "COP", cardLast4, createdAt }`.
