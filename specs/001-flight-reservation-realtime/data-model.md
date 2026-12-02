# Data Model — 001 Flight Reservation Realtime

> PL-5a (APR-025). Modelo lógico para PostgreSQL 18 vía Prisma 7.10.1. Los nombres son orientativos; el `schema.prisma` se escribe en Implement.
> Instantes en UTC (`timestamptz`); importes en COP como enteros (D-46).

## Enumeraciones

| Enum | Valores | Notas |
|---|---|---|
| `UserRole` | `CLIENT`, `ADMIN` | D-18 |
| `FlightStatus` | `SCHEDULED`, `DELAYED`, `CANCELLED` | Lo fija el administrador (FR-008). **Agotado no se almacena**: se deriva (FR-007) |
| `SeatStatus` | `AVAILABLE`, `LOCKED`, `OCCUPIED` | Spec: Disponible / Bloqueado / Ocupado |
| `SelectionStatus` | `ACTIVE`, `RELEASED`, `EXPIRED`, `CONFIRMED`, `CANCELLED` | `CANCELLED` = liberada por cancelación del vuelo (D-27) |

**Estado visible del vuelo (derivado, para la UI y la API):** `CANCELLED` > `SOLD_OUT` (0 disponibles) > `DELAYED` > `SCHEDULED`. La API devuelve además `status` y `soldOut` por separado.

## Entidades

### User
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| username | text | **UNIQUE** |
| passwordHash | text | argon2 (R7) |
| displayName | text | — |
| role | UserRole | — |
| createdAt | timestamptz | default now() |

### AircraftModel
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| code | text | **UNIQUE** (`S`, `M`) |
| name | text | — |
| rows | int | > 0 |
| seatLetters | text | p. ej. `ABCD`, `ABCDEF` |

### Flight
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| flightNumber | text | **UNIQUE** (p. ej. `FN101`) |
| origin / destination | char(3) | códigos de ciudad; origin ≠ destination |
| departureAt / arrivalAt | timestamptz | arrivalAt > departureAt |
| fare | int | > 0, COP (D-32, D-46) |
| status | FlightStatus | default `SCHEDULED` |
| aircraftModelId | uuid | FK → AircraftModel |
| seatVersion | int | default 0; se incrementa en la misma transacción que cualquier cambio de asientos o de estado (R2) |
| updatedAt | timestamptz | — |

Índices: `(origin, destination, departureAt)` para la búsqueda (FR-004).

### FlightSeat
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| flightId | uuid | FK → Flight |
| seatCode | text | p. ej. `12C`; **UNIQUE(flightId, seatCode)** |
| row / letter | int / char(1) | para dibujar el mapa |
| status | SeatStatus | default `AVAILABLE` |
| selectionId | uuid? | FK → Selection; no nulo solo si `LOCKED` |
| lockedByUserId | uuid? | Desnormalizado para FR-015 |
| lockExpiresAt | timestamptz? | Copia de `Selection.expiresAt` (un temporizador por selección; D-23) |

Índices: `(flightId, status)` para los conteos (FR-024) y `(status, lockExpiresAt)` para el barrido (R4).

### Selection
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| userId | uuid | FK → User (rol CLIENT) |
| flightId | uuid | FK → Flight |
| status | SelectionStatus | default `ACTIVE` |
| expiresAt | timestamptz | `now() + LOCK_TTL` al bloquear el **primer** asiento (FR-012) |
| createdAt / updatedAt | timestamptz | — |

Restricción: **índice único parcial** `(userId, flightId) WHERE status = 'ACTIVE'`. Una sola selección activa por cliente y vuelo; añadir asientos amplía esa selección sin reiniciar el temporizador.

### Booking
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| code | char(8) | **UNIQUE** (base32 Crockford; R6; BR-006) |
| selectionId | uuid | **UNIQUE** FK → Selection (una reserva por selección; FR-021) |
| userId / flightId | uuid | FK |
| seatCount | int | — |
| totalAmount | int | `fare × seatCount` (D-32) |
| cardLast4 | char(4) | Único dato de tarjeta que se guarda (FR-018) |
| createdAt | timestamptz | — |

Los pagos rechazados no se persisten: devuelven un error de dominio sin cambiar estado.

### BookingSeat (pasajero por asiento)
| Campo | Tipo | Restricciones |
|---|---|---|
| id | uuid | PK |
| bookingId | uuid | FK → Booking |
| seatId | uuid | **UNIQUE** FK → FlightSeat (**BR-001: red de seguridad contra la doble reserva**) |
| passengerName | text | no vacío (FR-017) |

## Transiciones de estado

### FlightSeat
| Desde | Hacia | Disparador | Condición (en la misma transacción) | Ref. |
|---|---|---|---|---|
| AVAILABLE | LOCKED | Cliente bloquea | Vuelo ≠ CANCELLED; asiento AVAILABLE **o** LOCKED con `lockExpiresAt <= now()`; total de la selección ≤ N | FR-010, FR-011, BR-008 |
| LOCKED | AVAILABLE | Expiración (barrido o perezosa) | `lockExpiresAt <= now()`; Selection → EXPIRED | FR-012 |
| LOCKED | AVAILABLE | El dueño libera | `lockedByUserId = usuario`; si la selección queda vacía → RELEASED | FR-013 |
| LOCKED | AVAILABLE | El admin cancela el vuelo | Todas las selecciones ACTIVE del vuelo → CANCELLED | D-27 |
| LOCKED | OCCUPIED | El dueño confirma | Selection ACTIVE, `expiresAt > now()`, dueño, vuelo ≠ CANCELLED, pago simulado aprobado; todos o ninguno | FR-019 a FR-022 |
| OCCUPIED | — | — | Prohibida | BR-005 |

Prohibidas: AVAILABLE → OCCUPIED (BR-004); LOCKED de A → LOCKED de B si el bloqueo sigue vigente.

### Selection
`ACTIVE → CONFIRMED | RELEASED | EXPIRED | CANCELLED`. Todos son estados finales.

### Flight (administrador)
`SCHEDULED ⇄ DELAYED`; `SCHEDULED | DELAYED → CANCELLED`. Cancelar es final: libera los bloqueos y conserva las reservas (D-27). `SOLD_OUT` es derivado.

## Invariantes (verificables en pruebas)

| ID | Invariante | Garantía | Ref. |
|---|---|---|---|
| I1 | Disponibles + Bloqueados + Ocupados = total de asientos del vuelo | Un solo campo `status` por asiento | FR-025 |
| I2 | Un asiento tiene como máximo 1 reserva | `UNIQUE(BookingSeat.seatId)` | BR-001 |
| I3 | Un asiento tiene como máximo 1 bloqueo vigente | UPDATE condicional atómico (R3) | BR-002, FR-011 |
| I4 | Una selección genera como máximo 1 reserva | `UNIQUE(Booking.selectionId)` + transacción (R5) | FR-021 |
| I5 | Códigos de reserva únicos | `UNIQUE(Booking.code)` | BR-006 |
| I6 | Una selección activa por cliente y vuelo, con ≤ N asientos | Índice único parcial + conteo en la transacción | D-22, D-23 |
| I7 | `LOCKED` ⇔ `selectionId`, `lockedByUserId` y `lockExpiresAt` no nulos | Validación en la transacción (opcional: CHECK en BD) | — |
| I8 | Los asientos OCCUPIED nunca cambian | Ninguna operación los selecciona como origen | BR-005 |
| I9 | Los eventos difundidos reflejan estados ya confirmados | Emisión después del commit, con `seatVersion` | FR-028 |
