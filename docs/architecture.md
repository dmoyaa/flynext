# Arquitectura — FlyNext

> Entregable obligatorio [PDF p.3–4 §6.2]. Completado en Plan (PL-7, APR-028; FLYN-8 / TEC-02).
> Decisiones de base: D-44 (stack y research R1–R10), D-45 a D-51. Detalle complementario, que aquí no se repite: `specs/001-flight-reservation-realtime/{plan.md, data-model.md, contracts/, quickstart.md}` y `docs/design/ux-ui.md`.

## 1. Diagrama de arquitectura

### 1.1 Contenedores
```mermaid
flowchart LR
  subgraph Browser["Navegador (N clientes)"]
    SPA["Angular 22 SPA<br/>core: auth · http · realtime"]
  end
  subgraph Server["Backend NestJS 12 (Node 22, :3000)"]
    REST["Controllers REST /api<br/>Guards JWT + Roles"]
    SVC["Servicios de dominio<br/>flights · selections · bookings"]
    EXP["ExpirationScheduler<br/>barrido periódico + arranque"]
    RT["RealtimeGateway (Socket.IO)<br/>rooms: flights · flight:{id} · dashboard:{id} · user:{id}"]
    PRISMA["PrismaService (Prisma 7)"]
  end
  DB[("PostgreSQL 18<br/>Docker Compose")]

  SPA -- "HTTPS/JSON: mutaciones y snapshots" --> REST
  SPA <-. "WebSocket: solo push + subscribe" .-> RT
  REST --> SVC
  EXP --> SVC
  SVC -- "transacciones" --> PRISMA --> DB
  SVC -- "eventos de dominio tras COMMIT" --> RT
```

### 1.2 Módulos del backend
| Módulo | Responsabilidad | Depende de |
|---|---|---|
| `config` | Carga y valida las variables de entorno (`plan.md` §Configuración) | — |
| `prisma` | `PrismaService` y helper de transacción | config |
| `auth` | Login (E1, E2), emisión y validación de JWT, `JwtAuthGuard`, `RolesGuard`, auth del handshake | prisma, config |
| `flights` | Búsqueda (E3), detalle (E4), cambio de estado (E13), `displayStatus` (D-48) | prisma, realtime |
| `seats` | Mapa (E5) y ocupación (E12) | prisma |
| `selections` | Bloquear y liberar (E6 a E9) | prisma, realtime, config |
| `bookings` | Confirmar (E10), pago simulado (D-47), código (R6), boleto (E11) | prisma, realtime |
| `expiration` | Barrido periódico y al arrancar (R4) | selections, realtime |
| `realtime` | Gateway, rooms, `RealtimePublisher.publish(events)` | auth |
| `common` | Errores de dominio, filtro de excepciones con el formato de `rest-api.md`, DTOs y `ValidationPipe` | — |

**Regla de dependencia:** los controllers y el gateway no contienen reglas de negocio. Los servicios no conocen HTTP ni Socket.IO: devuelven **eventos de dominio** que el publicador emite.

## 2. Justificación de la arquitectura
| Decisión | Motivo | Alternativas descartadas |
|---|---|---|
| Monolito modular NestJS + SPA Angular (R1) | Un día de desarrollo, un único proceso de servidor, y la separación por módulos basta para mantenerlo | Microservicios, BFF: sobreingeniería (Constitución V) |
| PostgreSQL como única fuente de verdad (R3, R4) | Las transacciones y restricciones `UNIQUE` garantizan la no doble reserva aunque falle la lógica de aplicación | Redis para bloqueos: un segundo sistema de estado que habría que mantener coherente |
| REST para mutar + Socket.IO para push (R2) | Errores HTTP claros por operación, fácil de probar; Socket.IO aporta rooms y reconexión automática | Mutaciones por WebSocket: rompen la semántica de errores. SSE: sin rooms ni canal bidireccional para suscribirse. Polling: más carga y latencia visible |
| Prisma 7 + SQL crudo puntual | Prisma para el CRUD y las migraciones; `$queryRaw` para los `UPDATE … RETURNING` condicionales | ORM puro: no expresa el UPDATE condicional con RETURNING. SQL puro: más código repetitivo |
| Compose solo para PostgreSQL (R9) | Arranque reproducible sin contenerizar el ciclo de desarrollo | Todo en contenedores: arranques más lentos y depuración más pesada |

## 3. Manejo de concurrencia

### 3.1 Principios
1. **La base de datos decide.** Cada operación de estado es **una transacción** `READ COMMITTED` con bloqueos de fila explícitos. No se usa `SERIALIZABLE`, porque obligaría a reintentar por fallos de serialización sin aportar nada aquí.
2. **Orden fijo de bloqueo**, para evitar deadlocks: **vuelo → selección → asientos**. Toda transacción que cambia asientos o estado empieza con `UPDATE flight SET seat_version = seat_version + 1 … RETURNING …`, que bloquea la fila del vuelo e incrementa la versión (R2). En consecuencia, **las mutaciones de un mismo vuelo se serializan**. Es aceptable para el alcance (D-34, sin métricas), y los vuelos distintos no se bloquean entre sí.
3. **El UPDATE condicional es la garantía; `UNIQUE` es la red de seguridad** (I2 a I6).
4. **Reloj de la BD:** las comparaciones de expiración usan `clock_timestamp()` **después** de tener el bloqueo del vuelo. No se usa `now()`, que en PostgreSQL es la hora de inicio de la transacción.

### 3.2 Bloquear asientos (E7) — pseudocódigo
```sql
BEGIN;
-- 1. Bloquea el vuelo y versiona (0 filas → 404 o FLIGHT_CANCELLED)
UPDATE flight SET seat_version = seat_version + 1
 WHERE id = $flight AND status <> 'CANCELLED' RETURNING seat_version;
-- 2. Expiración perezosa de este vuelo (R4): libera asientos y marca las selecciones EXPIRED
--    (comparte la rutina del barrido, §3.5; sus eventos se acumulan)
-- 3. Selección activa del usuario: SELECT … FOR UPDATE; si no existe, INSERT con
--    expires_at = clock_timestamp() + LOCK_TTL (índice único parcial: una activa por usuario y vuelo; D-49)
-- 4. Límite: asientos actuales + n ≤ MAX_SEATS_PER_SELECTION, si no → 422 SEAT_LIMIT_EXCEEDED
-- 5. Bloqueo atómico, todo o nada
UPDATE flight_seat
   SET status = 'LOCKED', selection_id = $sel, locked_by_user_id = $user, lock_expires_at = $sel_expires
 WHERE flight_id = $flight AND id = ANY($seatIds) AND status = 'AVAILABLE'
RETURNING id;
-- 6. Si filas devueltas < n → ROLLBACK y 409 SEAT_UNAVAILABLE (details.unavailableSeatIds = diferencia)
COMMIT;  -- después: publish(seats.changed LOCKED, occupancy.changed, flight.updated si cambia soldOut)
```
Si dos clientes piden el mismo asiento, el segundo espera al bloqueo del vuelo. Al entrar, ve `status = 'LOCKED'`, el UPDATE devuelve menos filas y la transacción se revierte entera (AC-003, SC-001).

### 3.3 Liberar (E8, E9)
Mismo orden de bloqueo. `UPDATE flight_seat SET status='AVAILABLE', <campos de bloqueo> = NULL WHERE selection_id = $sel AND locked_by_user_id = $user [AND id = $seat] RETURNING id`. Si la selección queda vacía → `RELEASED`.

### 3.4 Confirmar (E10) — idempotente, todo o nada
1. **Fuera de la transacción:** validar el formato del pago (422) y la tarjeta de rechazo (402). Ninguno de los dos cambia estado (AC-015, AC-016).
2. `BEGIN` → bloquear y versionar el vuelo (sin filtrar por estado) → `SELECT selection … FOR UPDATE`.
3. Si ya está `CONFIRMED`: `ROLLBACK` y devolver **el boleto existente** con un 200 (AC-014, SC-002).
4. Comprobar: es el dueño (403), está `ACTIVE` (409), `expires_at > clock_timestamp()` (si no → la selección se expira en esa misma transacción, `COMMIT`, y se responde 409 `SELECTION_EXPIRED`), vuelo ≠ CANCELLED (409), y los pasajeros cubren exactamente los asientos (400).
5. `UPDATE flight_seat SET status='OCCUPIED', <bloqueo>=NULL WHERE selection_id=$sel AND status='LOCKED'` → el número de filas tiene que coincidir con los asientos de la selección.
6. `INSERT booking` (code base32 Crockford, `UNIQUE`), `INSERT booking_seat × n` (`UNIQUE(seat_id)`), `selection → CONFIRMED`, `COMMIT`.
7. Si el código colisiona (violación de `UNIQUE` en `booking.code`), se reintenta la transacción entera con otro código, hasta 3 veces (R6). Cualquier otra violación de `UNIQUE` se trata como un fallo de invariante: 409 y log de error.

### 3.5 Expiración (R4)
- **Barrido** cada `SWEEP_INTERVAL_MS` y **al arrancar**:
  1. buscar los vuelos con selecciones `ACTIVE` y `expires_at <= clock_timestamp()`;
  2. por cada vuelo, una transacción con el mismo orden de bloqueo: asientos → AVAILABLE, selecciones → `EXPIRED`;
  3. `COMMIT` y publicar `seats.changed EXPIRED`, `occupancy.changed`, `flight.updated` si cambia `soldOut`, y `selection.ended` a cada dueño.
- **Comprobación perezosa:** la misma rutina corre dentro de E7 y E10, así que la expiración no depende de la frecuencia del barrido.
- **Carrera confirmación/expiración** (AC-018, SC-003): las dos operaciones compiten por el bloqueo del vuelo. La que lo consigue primero decide; la otra ve el estado final (selección `EXPIRED` o `CONFIRMED`) y termina sin efecto. Hay un único resultado.

### 3.6 Cancelación de vuelo (E13, D-27)
Bloquear el vuelo → `status = CANCELLED` → asientos `LOCKED` → AVAILABLE → selecciones `ACTIVE` → `CANCELLED` → `COMMIT`. Se publican `flight.updated`, `seats.changed FLIGHT_CANCELLED`, `occupancy.changed` y `selection.ended`. Los asientos `OCCUPIED` no cambian (BR-005).

### 3.7 Secuencia: bloqueo concurrente
```mermaid
sequenceDiagram
  participant A as Cliente A
  participant B as Cliente B
  participant API as NestJS
  participant DB as PostgreSQL
  par
    A->>API: POST selection/seats [3C]
  and
    B->>API: POST selection/seats [3C]
  end
  API->>DB: TX-A: UPDATE flight (lock) … UPDATE seat 3C WHERE AVAILABLE → 1 fila
  API->>DB: TX-B: UPDATE flight (espera el lock de TX-A)
  DB-->>API: TX-A COMMIT
  API-->>A: 200 Selection
  API--)A: seats.changed (v+1)
  API--)B: seats.changed (v+1)
  DB-->>API: TX-B obtiene el lock; UPDATE seat 3C WHERE AVAILABLE → 0 filas → ROLLBACK
  API-->>B: 409 SEAT_UNAVAILABLE [3C]
```

## 4. Tiempo real
- **Mecanismo** (NFR-002, R2): Socket.IO 4.8 en el mismo proceso y puerto que la API. Sirve solo para *push* y suscripción a rooms; el contrato está en `contracts/realtime-events.md`.
- **Emisión tras el COMMIT** (FR-028, I9): cada servicio ejecuta `prisma.$transaction(fn)`, `fn` devuelve `{ result, events }` y, **solo si el commit tiene éxito**, `RealtimePublisher.publish(events)`. Un rollback no emite nada.
- **Orden y pérdida:**
  - cada evento lleva `seatVersion`;
  - el cliente descarta las versiones ≤ la local y, si detecta un hueco, pide de nuevo el snapshot (REST);
  - al reconectar, siempre se resincroniza.
  - Así se cubre la pérdida de eventos sin necesidad de un *outbox*.
- **Autenticación del socket:** JWT opcional en `handshake.auth.token`. Con token válido, el socket se une a `user:{id}`; la room `dashboard:{id}` exige token (AC-029).
- **Definición de "tiempo real"** (D-34): el cambio se ve sin recargar una vez confirmado por el servidor. No se fijan métricas numéricas.

### 4.1 Secuencia: reconexión (AC-031, AC-032)
```mermaid
sequenceDiagram
  participant C as Cliente
  participant RT as Gateway
  participant API as REST
  C--xRT: disconnect → UI "Sin conexión", acciones deshabilitadas
  Note over C: el bloqueo sigue vigente en la BD (D-26)
  C->>RT: reconnect (auth.token)
  C->>RT: subscribe:flight {id}
  C->>API: GET /flights/:id/seats (snapshot vN)
  RT--)C: eventos (en buffer)
  C->>C: aplica los eventos con v > N → UI "Reconectado", acciones habilitadas
```

## 5. Seguridad (Constitución VIII)
- **Autenticación:**
  - JWT HS256 firmado con `JWT_SECRET` y caducidad `JWT_TTL`;
  - contraseñas con hash argon2 (R7);
  - cuentas semilla únicamente (D-18).
- **Autorización:**
  - `RolesGuard` en cada endpoint según `rest-api.md`;
  - la propiedad de la selección se comprueba **dentro** de la transacción;
  - el admin no puede comprar (FR-003).
- **Entrada:**
  - `ValidationPipe` global con `whitelist` y `forbidNonWhitelisted`;
  - DTOs con class-validator, sin dependencias nuevas fuera de la pila de NestJS (la versión exacta se fija en Tasks);
  - las consultas crudas usan siempre parámetros de `$queryRaw` con *tagged template*, nunca concatenación.
- **Datos de pago:**
  - el número completo no se persiste ni se registra;
  - los datos de pago no se registran: el servicio solo escribe en el log el identificador de la selección y el código de error ante conflictos (`bookings.service.ts`), y la revisión de T062 confirmó que el número completo no aparece en los logs capturados;
  - solo se guarda `cardLast4` (D-47).
- **Secretos:** `.env` fuera del control de versiones; `.env.example` lleva placeholders (NFR-008).
- **Red:** CORS limitado a `CORS_ORIGIN`, tanto en REST como en Socket.IO.

## 6. Configuración y ejecución local
Variables y valores por defecto en `plan.md` §Configuración. Pasos de arranque en `quickstart.md`. Compose tiene dos servicios:
- `postgres`, para desarrollo, con volumen;
- `postgres-test`, para pruebas, efímero y en otro puerto.

## 7. Estrategia de pruebas (Constitución VII, R8)
| Nivel | Herramienta | Qué demuestra | Criterio |
|---|---|---|---|
| Unitarias | Jest | Luhn y validación del pago, código base32, `displayStatus`, mapeo de errores | D-47, D-48 |
| Integración | Jest + `postgres-test` | N bloqueos simultáneos sobre un asiento → 1 éxito; confirmaciones simultáneas → 1 reserva; expiración; carrera confirmación/expiración; cancelación; invariante I1 tras cada escenario | SC-001 a SC-003, AC-003, AC-014, AC-018 |
| Tiempo real | Jest + 2 `socket.io-client` | A bloquea, libera, expira o confirma → B recibe el evento con la versión correcta; dashboard; cambio de estado de vuelo | SC-004 a SC-006 |
| E2E (P2) | Playwright, 2 contextos | Flujo completo con 2 navegadores | SC-004, SC-007 |

**Concurrencia real:** las pruebas lanzan las peticiones con `Promise.all` y conexiones independientes del pool, nunca en secuencia.

## 8. Riesgos y mitigaciones
| Riesgo | Mitigación |
|---|---|
| Caída del proceso entre el COMMIT y la emisión | El estado en la BD es correcto. Los clientes se corrigen al detectar un hueco de `seatVersion` o al reconectar (snapshot) |
| Contención por serializar en el vuelo | Las transacciones son cortas y el volumen de la demo es bajo (D-34). Alternativa documentada si hiciera falta: bloquear solo las filas de asiento ordenadas por id |
| Desfase de reloj entre cliente y servidor | La expiración usa solo el reloj de la BD. El contador de la UI (D-66) se calcula con `serverTime` de la respuesta, solo informa y no libera nada |
| Seed no idempotente o fechas pasadas | Seed con upsert y fechas relativas al momento del seed (R10) |
| Versiones incompatibles (TS 7 con Angular 22) | TS fijado en 6.0.x y versiones exactas en los lockfiles (D-44) |
| Barrido simultáneo con varias instancias | Fuera de alcance: una sola instancia. Aun así es seguro, por los bloqueos y las condiciones |
| Fallo de `publish()` después del COMMIT (hallazgo D2) | Corregido (D-65): el error se registra y no se propaga; la respuesta refleja la operación guardada y los clientes se resincronizan por `seatVersion` |
| Detección de desconexión | Socket.IO tarda unos 45 s en detectar una red cortada (heartbeat); al volver, la reconexión y la resincronización tardaron 1 s (VAL-3, D8) |

## 9. Decisiones técnicas (ADR resumidos)
| ADR | Decisión | Fuente |
|---|---|---|
| ADR-01 | Stack: Angular 22.3 / NestJS 12.6 / TS 6.0 / Prisma 7.10.1 / PostgreSQL 18 / Socket.IO 4.8 | D-44 (R1) |
| ADR-02 | REST para las mutaciones; Socket.IO solo para push, con rooms y `seatVersion` | D-44 (R2), D-50 |
| ADR-03 | Concurrencia: transacción READ COMMITTED, bloqueo del vuelo, UPDATE condicional, `UNIQUE` como red | D-44 (R3), D-49 |
| ADR-04 | Expiración con el reloj de la BD: barrido, comprobación perezosa y barrido al arrancar | D-44 (R4), D-23, D-25 |
| ADR-05 | Confirmación transaccional e idempotente; pago simulado validado antes | D-44 (R5), D-47 |
| ADR-06 | Código de reserva base32 Crockford con `UNIQUE` | D-44 (R6) |
| ADR-07 | JWT + roles; argon2 | D-44 (R7), D-18 |
| ADR-08 | Emisión tras el commit sin outbox; resincronización por versión | Este documento §4 |
| ADR-09 | Compose solo para PostgreSQL; aplicaciones con npm | D-44 (R9), D-03 |
| ADR-10 | Zona horaria `America/Bogota`, UTC en BD; COP en enteros | D-45, D-46 |
| ADR-11 | Dirección UX/UI con WCAG 2.2 AA | D-13, D-51 |

Registro completo: `docs/decisions/decision-log.md`.

## 10. Implementación: diferencias con el diseño
Registradas durante Implement y Validate (`docs/governance/audit-log.md`):
- `@nestjs/cli` 12.0.15: la 12.6.3 prevista no existe en npm.
- `@prisma/adapter-pg` 7.10.1 para conectar Prisma 7 con PostgreSQL.
- *Overrides* de npm: `ws` 8.23.1 (bajo `engine.io-client`) y `effect` 3.22.6 (bajo `@prisma/config`).
- Jest 30 en modo ESM (`--experimental-vm-modules`) con `ts-jest` 29.4.15.
- Sin configuración de lint ni formato: el scaffold se redactó a mano por falta de red (desviación aceptada de T007).
- `GET /api/flights/:id/status` (E15, D-62) y `seatVersion` en `selection.ended` (D-61) se añadieron durante Implement y ya constan en los contratos (APR-066).
- Los fallos de emisión tras el commit se registran sin propagarse (D-65).
- Resumen por estado del administrador (D-69): `GET /api/flights/summary` (E16) agrupa en SQL; el cliente lo recarga con cada `flight.updated` sin eventos nuevos.
- Contador del tiempo restante (D-66): `Selection` incluye `expiresAt` y `serverTime`; reemplaza la exclusión de la cuenta regresiva de D-33.
- Sin lint ni formato: se mantiene en Validate (D-63).
- El checkout normaliza el vencimiento a `MM/AA` (acepta `MMAA` y `MM/AAAA`) antes de validar y enviar (FLYN-15), y el campo inserta la barra mientras se escribe (D-68).
