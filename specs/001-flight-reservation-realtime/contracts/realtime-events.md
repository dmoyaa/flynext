# Contrato de tiempo real (Socket.IO) — 001 Flight Reservation Realtime

> PL-5b (APR-026). Solo *push* servidor → cliente, más las suscripciones a rooms. Toda mutación va por REST (R2).
> Todos los eventos se emiten **después del commit** y llevan el `seatVersion` del vuelo (FR-028, I9).

## Conexión
- URL: el origen del backend (mismo host que `/api`), path Socket.IO por defecto.
- Autenticación opcional en el *handshake*: `io(url, { auth: { token } })`.
  - Sin token: conexión anónima (búsqueda y mapa públicos; D-19).
  - Con token válido: el servidor une el socket a `user:{userId}`.
  - Token inválido: `connect_error` con `UNAUTHENTICATED`.

## Rooms y suscripciones (cliente → servidor, con *ack* `{ ok: true }` o `{ ok: false, code }`)

| Evento | Payload | Room | Requisito | Ref. |
|---|---|---|---|---|
| `subscribe:flights` | — | `flights` | Ninguno | FR-006 |
| `subscribe:flight` | `{ flightId }` | `flight:{flightId}` | Ninguno | FR-009 |
| `subscribe:dashboard` | `{ flightId }` | `dashboard:{flightId}` | Token CLIENT o ADMIN; si no, `ack { ok: false, code: "UNAUTHENTICATED" }` | FR-024, AC-029 |
| `unsubscribe:flight` / `unsubscribe:dashboard` | `{ flightId }` | — | — | — |

## Eventos servidor → cliente

| Evento | Room(s) | Payload | Disparadores | Ref. |
|---|---|---|---|---|
| `seats.changed` | `flight:{id}` | `{ flightId, seatVersion, reason: "LOCKED" \| "RELEASED" \| "EXPIRED" \| "FLIGHT_CANCELLED" \| "CONFIRMED", seats: [{ id, seatCode, status, lockedByUserId \| null }] }` | Bloquear, liberar, expirar, cancelar vuelo, confirmar | FR-026, AC-002, AC-004, AC-012 |
| `occupancy.changed` | `dashboard:{id}` | `{ flightId, seatVersion, counts: { available, locked, occupied, total }, displayStatus }` | Los mismos que `seats.changed` y los cambios de estado | FR-024, FR-025, AC-027 |
| `flight.updated` | `flights`, `flight:{id}`, `dashboard:{id}` | `{ flightId, seatVersion, status, soldOut, displayStatus, availableSeats }` | Cambio de estado por el admin; paso de y hacia Agotado; cambio de disponibilidad | FR-006, FR-007, AC-022, AC-023 |
| `selection.ended` | `user:{userId}` | `{ selectionId, flightId, seatVersion, reason: "EXPIRED" \| "FLIGHT_CANCELLED" }` | Expiración o cancelación de la selección del usuario | FR-012, D-27 |

**Asientos propios (FR-015):** el cliente compara `lockedByUserId` con su propio `user.id`. Es un identificador opaco: no contiene datos personales.

## Protocolo de sincronización (FR-027, FR-029)
1. Al `connect`, o en cada `reconnect`, el cliente se suscribe a sus rooms.
2. Pide el snapshot por REST (E5, E12 o E3, según la vista) y **guarda en un buffer** los eventos que lleguen mientras tanto.
3. Aplica los eventos del buffer y los siguientes **solo si `seatVersion` > la versión local**. Ignora los obsoletos.
4. Si detecta un **hueco** (`seatVersion` > local + 1), pide de nuevo el snapshot.
5. **Indicador de conexión** (FR-029, AC-032):
   - `disconnect` → "Sin conexión en tiempo real", y se deshabilitan las acciones que dependen del estado vigente;
   - `reconnect` → "Reconectado", y se resincroniza (paso 2).
