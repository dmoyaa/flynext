---
description: "Tareas de implementación — 001 Flight Reservation Realtime"
---

# Tasks: Sistema de reservas de vuelos en tiempo real

**Input**: `specs/001-flight-reservation-realtime/` (spec, research, plan, data-model, contracts, quickstart) · `docs/architecture.md` · `docs/design/ux-ui.md`

**Prerequisites**: Plan VERIFIED (gate 18/18, APR-031). Redactado directamente con la plantilla oficial (D-53, APR-033).

**Tests**: **obligatorios** (Constitución VII, NFR-007). Las pruebas de cada historia se escriben **primero** y deben **fallar** antes de implementar.

**Organization**: por historia de usuario.
- US1 = HU-02 (P1)
- US2 = HU-03 (P1)
- US3 = HU-01 (P2)
- US4 = HU-04 (P2)

Mapeo a Jira según D-54.

## Format: `[ID] [P?] [Story] Descripción — ruta · Ref · Jira`

- **[P]**: se puede hacer en paralelo (archivos distintos y sin dependencias pendientes).
- **[Story]**: US1 a US4. Setup, Foundational y Polish no llevan etiqueta.
- Rutas según la estructura de `plan.md` (`backend/`, `frontend/`).

## Reglas para Implement (Codex)

- **Versiones exactas** (D-44), fijadas en los `package-lock.json`:
  - Angular 22.3.x, NestJS 12.6.x;
  - **TypeScript ~6.0.x**: TS 7 es incompatible;
  - **Prisma CLI y `@prisma/client` 7.10.1**, no la RC 8 aunque la skill `prisma-orm-setup` la proponga por defecto;
  - Socket.IO y `socket.io-client` 4.8.4, `@nestjs/jwt` 12.0.5, argon2 0.45.2, Jest 30.5.2, Playwright 1.65.2.
- **Solo las dependencias listadas en T005 y T006.** Cualquier otra requiere una propuesta y una APR.
- La lógica transaccional sigue `docs/architecture.md` §3 al pie de la letra:
  - orden de bloqueo vuelo → selección → asientos;
  - `clock_timestamp()`;
  - emisión solo después del commit.
- No se hacen commits ni push sin APR. Las evidencias son las salidas reales de los comandos.

---

## Phase 1: Setup (infraestructura compartida) — FLYN-9

- [ ] T001 Crear `.nvmrc` (`22`) y `.gitignore` en la raíz (`node_modules/`, `dist/`, `coverage/`, `.env`, `playwright-report/`) — `/` · XIII
- [ ] T002 Crear `docker-compose.yml` con dos servicios `postgres:18-alpine`:
  - `postgres`: puerto 5432, volumen con nombre;
  - `postgres-test`: puerto 5433, `tmpfs`, efímero;
  - credenciales de desarrollo, no sensibles.
  — `docker-compose.yml` · R9, NFR-005
- [ ] T003 Crear el scaffold de NestJS 12.6.x en `backend/` con npm y TypeScript `strict`, fijando TS ~6.0.x — `backend/` · R1
- [ ] T004 [P] Crear el scaffold de Angular 22.3.x en `frontend/` con standalone, routing, `strict` y TS ~6.0.x — `frontend/` · R1
- [ ] T005 Dependencias exactas del backend:
  - runtime: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `@nestjs/jwt@12.0.5`, `socket.io@4.8.4`, `argon2@0.45.2`, `@prisma/client@7.10.1`, `class-validator` y `class-transformer` (**versión a fijar en la propia tarea, con justificación**, D-52);
  - desarrollo: `prisma@7.10.1`, `jest@30.5.2`, `ts-jest`, `supertest`, `socket.io-client@4.8.4` y tipos.
  — `backend/package.json` · D-44
- [ ] T006 [P] Dependencias exactas del frontend: `socket.io-client@4.8.4`. Desarrollo: `@playwright/test@1.65.2` (P2) — `frontend/package.json` · D-44
- [ ] T007 Scripts npm del backend: `start:dev`, `test` (unitarias), `test:integration`, `test:realtime` y `prisma.seed`. Lint y formato con la configuración que trae el scaffold. — `backend/package.json` · `quickstart.md`
- [ ] T008 [P] Crear `backend/.env.example` con las variables de `plan.md` §Configuración, con placeholders y sin secretos reales — `backend/.env.example` · NFR-008

---

## Phase 2: Foundational (bloqueante)

**⚠️ No se empieza ninguna historia hasta completar esta fase.**

### Backend — persistencia (FLYN-9)
- [ ] T009 Escribir `schema.prisma` según `data-model.md`: enums, User, AircraftModel, Flight (con `seatVersion`), FlightSeat, Selection, Booking y BookingSeat; `UNIQUE` e índices — `backend/prisma/schema.prisma` · I2, I4, I5
- [ ] T010 Migración inicial, editada con SQL para:
  - el **índice único parcial** `selection(user_id, flight_id) WHERE status='ACTIVE'`;
  - el `CHECK` de coherencia del bloqueo (I7).
  — `backend/prisma/migrations/` · I6, I7, D-49
- [ ] T011 Seed idempotente según R10:
  - aeronaves S (10×4) y M (20×6), con los asientos generados por vuelo;
  - 6 vuelos BOG↔MDE, BOG↔CTG y MDE↔CLO, de hoy+1 a hoy+3 en `America/Bogota`;
  - 1 vuelo Retrasado y 1 vuelo S casi lleno, con reservas semilla;
  - usuarios `cliente1`, `cliente2` y `admin` con hash argon2.
  — `backend/prisma/seed.ts` · FR-030, D-35, D-45, D-46

### Backend — núcleo
- [ ] T012 [P] Módulo `config`: carga y valida las variables y falla al arrancar si falta alguna obligatoria — `backend/src/config/` · plan §Configuración
- [ ] T013 [P] `PrismaService` y helper `runInTransaction(fn)`, que devuelve `{ result, events }` y publica **solo tras el commit** — `backend/src/prisma/` · FR-028, I9, arch §4
- [ ] T014 [P] Módulo `common`:
  - clases `DomainError` con los códigos de `rest-api.md`;
  - filtro de excepciones con el formato `{ error: { code, message, details } }`;
  - `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`).
  — `backend/src/common/` · NFR-004
- [ ] T015 [P] Pruebas primero: unitarias de `RolesGuard` y `JwtAuthGuard`; integración de E1 y E2 (login correcto e incorrecto, `me`) — `backend/test/unit/auth.spec.ts`, `backend/test/integration/auth.spec.ts` · FR-001 a FR-003
- [ ] T016 Módulo `auth`:
  - E1 y E2;
  - `JwtAuthGuard` propio con `JwtService` (D-55);
  - guard de autenticación opcional para E5;
  - `RolesGuard` y `@Roles()`;
  - verificación con argon2.
  — `backend/src/auth/` · FR-001 a FR-003, R7
- [ ] T017 Módulo `realtime`:
  - `RealtimeGateway` con JWT opcional en el handshake y room `user:{id}`;
  - `subscribe:*` y `unsubscribe:*` con *ack*;
  - `dashboard:{id}` exige token;
  - `RealtimePublisher.publish(events)`.
  — `backend/src/realtime/` · `realtime-events.md`
- [ ] T018 `main.ts`: prefijo `/api`, CORS con `CORS_ORIGIN` en REST y Socket.IO, filtro global y E14 `GET /api/health` — `backend/src/main.ts` · NFR-005
- [ ] T019 Infraestructura de pruebas:
  - configuraciones de Jest (unit, integration y realtime);
  - *global setup* que aplica las migraciones sobre `postgres-test` y crea *fixtures* por prueba;
  - helper de **peticiones concurrentes reales** (`Promise.all` con conexiones independientes);
  - helper de 2 clientes `socket.io-client`;
  - `LOCK_TTL_SECONDS` y `SWEEP_INTERVAL_MS` cortos en las pruebas.
  — `backend/test/helpers/`, `backend/jest*.config.ts` · R8, FLYN-11

### Frontend — núcleo
- [ ] T020 [P] Tokens de diseño y estilos globales (`ux-ui.md` §2): variables CSS, tipografía del sistema, anillo de foco con offset y `prefers-reduced-motion` — `frontend/src/styles/` · D-51, NFR-006
- [ ] T021 [P] `core/auth`:
  - `AuthService` con el token en `sessionStorage` (D-57: una sesión por pestaña, lo que permite la demo con 2 clientes);
  - interceptor Bearer;
  - mapeo de errores de dominio;
  - guards de autenticación y de rol con `returnUrl`.
  — `frontend/src/app/core/auth/` · FR-001, AC-008, AC-029
- [ ] T022 `core/realtime`, `RealtimeService`:
  - conexión con token;
  - estado de conexión como *signal*;
  - `subscribe` con *ack*;
  - **protocolo de sincronización**: snapshot, buffer, descarte de `seatVersion` ≤ local, resincronización si hay hueco o al reconectar.
  — `frontend/src/app/core/realtime/` · FR-027, FR-029, `realtime-events.md`
- [ ] T023 Shell de la app: rutas de `ux-ui.md` §3, `AppHeader`, `ConnectionIndicator`, región `aria-live` y pantalla de login (§4.2) — `frontend/src/app/` · FR-001, FR-029
- [ ] T024 [P] Componentes compartidos: `FlightStatusBadge` (D-48), `ErrorSummary`, `EmptyState`, `Skeleton`, `ConfirmDialog` y `Toast` — `frontend/src/app/shared/` · ux §5

**Checkpoint**: el backend arranca sin errores en consola, el seed carga, el login funciona y el socket conecta.

---

## Phase 3: US1 — HU-02 Selección y bloqueo temporal (P1) 🎯 MVP — FLYN-4, FLYN-11

**Goal**: bloquear y liberar asientos de forma atómica, con expiración, visible en tiempo real para todos.

**Independent Test**: dos navegadores con distinto usuario sobre el mismo vuelo. Los bloqueos, liberaciones y expiraciones de uno se ven en el otro sin recargar.

### Tests (primero; deben fallar) ⚠️
- [ ] T025 [P] [US1] **Concurrencia**: 10 bloqueos simultáneos sobre el mismo asiento → exactamente 1 éxito y 9 respuestas 409 `SEAT_UNAVAILABLE`; I1 e I3 se mantienen — `backend/test/integration/lock-concurrency.spec.ts` · SC-001, AC-003
- [ ] T026 [P] [US1] Reglas del bloqueo:
  - multiasiento todo o nada;
  - límite de N (422);
  - asiento ajeno u ocupado (409);
  - vuelo cancelado (409);
  - sin token (401);
  - el admin no compra (403);
  - **una sola selección activa, que se amplía sin reiniciar `expiresAt`**.
  — `backend/test/integration/lock-rules.spec.ts` · AC-006 a AC-010, D-49
- [ ] T027 [P] [US1] **Expiración** con TTL corto:
  - por barrido, por comprobación perezosa y al arrancar;
  - los asientos vuelven a AVAILABLE y la selección pasa a EXPIRED;
  - el bloqueo se mantiene sin conexión hasta que expira.
  — `backend/test/integration/expiration.spec.ts` · AC-004, D-26, SC-003
- [ ] T028 [P] [US1] Liberar uno y todos: al quedar vacía pasa a RELEASED; quien no es dueño no puede — `backend/test/integration/release.spec.ts` · AC-005, FR-013
- [ ] T029 [P] [US1] **Tiempo real con 2 clientes**:
  - A bloquea → B recibe `seats.changed` con v+1;
  - lo mismo al liberar y al expirar;
  - al expirar, `selection.ended` **solo** al dueño;
  - un cliente nuevo ve el snapshot vigente;
  - un socket anónimo puede usar `flight:{id}` pero no `dashboard:{id}`.
  — `backend/test/realtime/seats.spec.ts` · AC-001, AC-002, AC-004, AC-030, SC-004

### Implementación
- [ ] T030 [US1] E4, detalle del vuelo con la aeronave, y E5, `SeatMap` con `mine` y `counts`, sin la hora de expiración — `backend/src/flights/`, `backend/src/seats/` · FR-009, FR-015
- [ ] T031 [P] [US1] Utilidad `displayStatus`/`soldOut` (D-48) con su prueba unitaria — `backend/src/flights/display-status.ts`, `backend/test/unit/display-status.spec.ts` · FR-005, FR-007
- [ ] T032 [US1] Rutina compartida `expireFlightLocks(tx, flightId)` (arch §3.5), que devuelve los eventos `EXPIRED` y `selection.ended` — `backend/src/expiration/` · FR-012
- [ ] T033 [US1] `SelectionsService.lock`, que sigue arch §3.2 (`$queryRaw` con *tagged template*, expiración perezosa y `flight.updated` si cambia `soldOut`). Además E6 y E7 — `backend/src/selections/` · FR-010, FR-011, FR-014, FR-016
- [ ] T034 [US1] `SelectionsService.release`, que sigue arch §3.3. Además E8 y E9 — `backend/src/selections/` · FR-013
- [ ] T035 [US1] `ExpirationScheduler`: `setInterval(SWEEP_INTERVAL_MS)` y barrido en `onApplicationBootstrap` (D-56) — `backend/src/expiration/` · R4
- [ ] T036 [US1] Pantalla `/flights/:id` (ux §4.3):
  - `SeatMap` con `role="grid"` y *roving tabindex*;
  - la codificación de los 4 estados, sin depender solo del color;
  - `SeatLegend` y `SelectionPanel` sin cuenta regresiva;
  - **sin actualizaciones optimistas**;
  - mensajes de conflicto y de límite;
  - diálogo de login para visitantes;
  - modo de solo lectura si el vuelo está cancelado;
  - diálogo ante `selection.ended`.
  — `frontend/src/app/features/flight/` · FR-009 a FR-016, AC-008, AC-009, NFR-006
- [ ] T037 [US1] Comportamiento sin conexión: deshabilitar las acciones, banner y resincronización al reconectar (ux §5.5) — `frontend/src/app/features/flight/`, `core/realtime/` · AC-031, AC-032

**Checkpoint**: pasan T025 a T029, y la demo de 2 ventanas del quickstart funciona en los pasos 1 a 4.

---

## Phase 4: US2 — HU-03 Confirmación y reserva (P1) — FLYN-5, FLYN-11

**Goal**: confirmar la selección vigente con pasajeros y pago simulado, de forma atómica e idempotente, y mostrar el boleto.

**Independent Test**: con una selección vigente, confirmar genera un código único y los asientos se ven ocupados en el otro cliente. Las confirmaciones duplicadas no crean una segunda reserva.

### Tests (primero) ⚠️
- [ ] T038 [P] [US2] Unitarias de la validación del pago: Luhn de 13 a 19 dígitos, `MM/AA` vigente, CVV de 3 o 4 dígitos, titular y tarjeta de rechazo `4000 0000 0000 0002`. Unitarias del generador de código base32 Crockford de 8 caracteres — `backend/test/unit/payment.spec.ts`, `booking-code.spec.ts` · D-47, R6
- [ ] T039 [P] [US2] **Confirmaciones concurrentes** de la misma selección (N simultáneas) → exactamente 1 reserva, y todas las respuestas devuelven el mismo `Ticket` — `backend/test/integration/confirm-concurrency.spec.ts` · SC-002, AC-014
- [ ] T040 [P] [US2] Reglas de la confirmación:
  - caso feliz: asientos en OCCUPIED, `totalAmount = fare × n`, solo se guarda `cardLast4` y **el número completo no aparece ni en la BD ni en los logs**;
  - selección expirada → 409 sin crear nada;
  - pago inválido → 422 y los asientos siguen bloqueados;
  - pago rechazado → 402;
  - no es el dueño → 403;
  - vuelo cancelado → 409;
  - los pasajeros no cuadran con los asientos → 400.
  — `backend/test/integration/confirm-rules.spec.ts` · AC-011, AC-013, AC-015 a AC-017, AC-019, FR-018, FR-022
- [ ] T041 [P] [US2] **Carrera confirmación/expiración** justo en el límite, repetida M veces → siempre un único resultado coherente (o reserva completa, o liberación completa) — `backend/test/integration/confirm-expiry-race.spec.ts` · AC-018, SC-003
- [ ] T042 [P] [US2] Tiempo real: A confirma → B recibe `seats.changed CONFIRMED` y los asientos aparecen OCCUPIED — `backend/test/realtime/confirm.spec.ts` · AC-012

### Implementación
- [ ] T043 [P] [US2] Validador del pago simulado y generador de código — `backend/src/bookings/payment.ts`, `booking-code.ts` · D-47, R6
- [ ] T044 [US2] `BookingsService.confirm`, que sigue arch §3.4:
  - el pago se valida antes de abrir la transacción;
  - idempotente;
  - reintenta hasta 3 veces si el código colisiona;
  - el *logger* redacta `payment.*`.
  Además E10 — `backend/src/bookings/` · FR-017 a FR-022, BR-001, BR-003
- [ ] T045 [US2] E11, `GET /api/bookings/:code`, solo para el dueño — `backend/src/bookings/` · FR-023
- [ ] T046 [US2] Pantalla de checkout (ux §4.4):
  - campos de pasajero por asiento;
  - formulario de pago con la etiqueta "Pago simulado — no se cobra";
  - validación en el cliente igual a D-47;
  - `ErrorSummary`;
  - un solo envío;
  - mensajes para `PAYMENT_REJECTED`, `SELECTION_EXPIRED` y `FLIGHT_CANCELLED`.
  — `frontend/src/app/features/checkout/` · FR-017, FR-018, AC-013, AC-015, AC-016
- [ ] T047 [US2] Boleto como tarjeta de embarque (ux §4.5): se muestra solo después del 201/200, el foco va al encabezado y tiene estilos `@media print` — `frontend/src/app/features/ticket/` · FR-021, FR-023, AC-011

**Checkpoint (MVP P1)**: pasan T038 a T042, y el flujo bloquear → confirmar → boleto funciona entre 2 ventanas (quickstart, pasos 5 y 6).

---

## Phase 5: US3 — HU-01 Búsqueda y estado de vuelos (P2) — FLYN-3

**Goal**: buscar vuelos por origen, destino y fecha, con los estados actualizados en vivo, y que el administrador pueda cambiar el estado.

**Independent Test**: la búsqueda muestra los resultados y el estado vacío. Cuando el admin cambia un estado, la búsqueda abierta en otra ventana se actualiza.

### Tests (primero) ⚠️
- [ ] T048 [P] [US3] E3: filtro por fecha en `America/Bogota`, comprobando los límites del día; resultados ordenados por salida; lista vacía si no hay vuelos — `backend/test/integration/search.spec.ts` · AC-020, AC-021, D-45
- [ ] T049 [P] [US3] E13:
  - transiciones permitidas; desde CANCELLED → 409; quien no es admin → 403;
  - **cancelar libera los bloqueos y pasa las selecciones a CANCELLED, sin tocar las reservas**;
  - después no se permiten nuevos bloqueos;
  - **los asientos OCCUPIED no cambian** al cancelar, al liberar ni al expirar.
  — `backend/test/integration/flight-status.spec.ts` · AC-024, AC-025, D-27, I8, BR-005
- [ ] T050 [P] [US3] Tiempo real: `flight.updated` llega a la room `flights` al cambiar el estado y al entrar o salir de Agotado — `backend/test/realtime/flights.spec.ts` · AC-022, AC-023, SC-006

### Implementación
- [ ] T051 [US3] E3, búsqueda, convirtiendo el día local a un rango UTC — `backend/src/flights/` · FR-004, FR-005
- [ ] T052 [US3] E13 y la transacción de cancelación según arch §3.6, con sus eventos — `backend/src/flights/` · FR-008, D-27
- [ ] T053 [US3] Pantalla de búsqueda (ux §4.1): formulario, lista comparable, badges, actualización en el sitio sin reordenar, anuncio `aria-live` y estado vacío — `frontend/src/app/features/search/` · FR-004 a FR-006, AC-020 a AC-023
- [ ] T054 [US3] Pantalla de admin (ux §4.7): tabla con `select` de estado y confirmación antes de cancelar. Para el admin, el mapa es de solo lectura — `frontend/src/app/features/admin/` · FR-003, FR-008, AC-024, AC-025

**Checkpoint**: pasan T048 a T050, y funciona el paso 8 de la demo del quickstart.

---

## Phase 6: US4 — HU-04 Dashboard (P2) — FLYN-6

**Goal**: conteos de disponibles, bloqueados y ocupados por vuelo, en vivo y coherentes con el mapa.

**Independent Test**: con el dashboard abierto, cada bloqueo, liberación, expiración y confirmación cambia los conteos, y estos coinciden con el mapa.

### Tests (primero) ⚠️
- [ ] T055 [P] [US4] E12: los conteos suman el total y **coinciden con los `counts` de E5** después de cada escenario; sin token → 401 — `backend/test/integration/occupancy.spec.ts` · AC-026, AC-028, AC-029, I1
- [ ] T056 [P] [US4] Tiempo real: la room `dashboard:{id}` exige token; llega `occupancy.changed` al bloquear, liberar, expirar y confirmar — `backend/test/realtime/dashboard.spec.ts` · AC-027, SC-005

### Implementación
- [ ] T057 [US4] E12 y la emisión de `occupancy.changed` en **todas** las rutas de mutación (bloquear, liberar, expirar, confirmar, cancelar) — `backend/src/seats/`, `selections/`, `bookings/`, `expiration/`, `flights/` · FR-024, FR-025, FR-026
- [ ] T058 [US4] Pantalla del dashboard (ux §4.6): cifras, barra apilada con las mismas tramas que el mapa, `aria-live` con debounce de 2 s y redirección a login — `frontend/src/app/features/dashboard/` · FR-024, FR-025, AC-026 a AC-029

**Checkpoint**: pasan T055 y T056, y funciona el paso 7 de la demo.

---

## Phase 7: Polish y transversales

- [ ] T059 [P] `README.md` basado en `quickstart.md`: requisitos, arranque, credenciales de demo, guion de la demo, pruebas, arquitectura resumida y enlaces a `docs/` — `README.md` · NFR-005, SC-007 · FLYN-13
- [ ] T060 [P] E2E con Playwright y 2 contextos: búsqueda → login → bloqueo visto por el otro → confirmación → boleto — `frontend/e2e/` · SC-004, SC-007 · FLYN-11 (P2)
- [ ] T061 Revisión de accesibilidad y responsive en la UI real:
  - recorrido solo con teclado y foco visible;
  - contraste;
  - 3 breakpoints;
  - zoom al 200%.
  Impeccable `audit`/`critique` **solo con APR** — `frontend/` · NFR-006, ux §6 y §9
- [ ] T062 [P] Revisión de seguridad:
  - prueba de que el número de tarjeta no aparece en los logs;
  - `.env` no versionado;
  - CORS;
  - `$queryRaw` solo con parámetros.
  — `backend/` · Constitución VIII
- [ ] T063 Validar `quickstart.md` y el README desde un clon limpio, sin errores en la consola del backend — `/` · NFR-004, NFR-005, SC-007
- [ ] T064 [OPCIONAL — D-58: solo si sobra tiempo] CI en GitHub Actions: pruebas unitarias y de integración del backend con un servicio PostgreSQL, y build del frontend — `.github/workflows/ci.yml` · FLYN-10
- [ ] T065 Aportar los hechos reales de Implement para `docs/ia.md`. Codex los propone; los escribe el agente con APR — `docs/ia.md` · FLYN-12

> **Fuera de Implement:** FLYN-14 (checklist del PDF §7, evidencias de SC-001 a SC-009 y sustentación) se hace en **Validate**. FLYN-7 ya está cumplida en Specify y Plan.

---

## Dependencies & Execution Order

- **Setup (T001 a T008)** → **Foundational (T009 a T024)**, que bloquea todo lo demás.
- **US1 (P1)** depende de Foundational.
- **US2 (P1)** depende de US1, porque necesita la selección (Jira: FLYN-4 *blocks* FLYN-5).
- **US3 (P2)** depende de Foundational y de T031 (`displayStatus`). Puede hacerse en paralelo con US2.
- **US4 (P2)** depende de US1 (Jira: FLYN-4 *blocks* FLYN-6). T057 toca los servicios de US1 a US3, así que va después de ellos.
- **Polish** va después de las historias que se entreguen.
- **Dentro de cada historia:** pruebas (fallando) → backend → frontend.

### Parallel Opportunities
- Setup: T004, T006 y T008 en paralelo con T003, T005 y T007.
- Foundational: T012 a T015 en paralelo; T020, T021 y T024 en paralelo con el backend.
- Pruebas de cada historia: todas las `[P]` a la vez (por ejemplo, T025 a T029).

```bash
# US1: lanzar las pruebas en paralelo
Task: "T025 concurrencia de bloqueo — backend/test/integration/lock-concurrency.spec.ts"
Task: "T026 reglas de bloqueo — backend/test/integration/lock-rules.spec.ts"
Task: "T027 expiración — backend/test/integration/expiration.spec.ts"
Task: "T029 tiempo real 2 clientes — backend/test/realtime/seats.spec.ts"
```

## Implementation Strategy

1. **MVP = P1**: Setup → Foundational → US1 → **parar y validar** → US2 → **parar y validar**. Con eso se cumple el núcleo: cero doble reserva, expiración y tiempo real.
2. **P2**: US3 → US4 → Polish (README, E2E, accesibilidad).
3. Cada checkpoint se cierra con la evidencia real de las pruebas y la validación humana, en la APR de Codex.

## Mapeo a Jira (D-54)

| Incidencia | Tareas |
|---|---|
| FLYN-3 (HU-01) | T048 a T054 |
| FLYN-4 (HU-02) | T025 a T037 |
| FLYN-5 (HU-03) | T038 a T047 |
| FLYN-6 (HU-04) | T055 a T058 |
| FLYN-9 (TEC-03) | T001 a T014, T016 a T019 |
| FLYN-10 (TEC-04) | T064 (opcional, D-58) |
| FLYN-11 (TEC-05) | T015, T019, T025 a T029, T038 a T042, T050, T056, T060 |
| FLYN-12 (TEC-06) | T065 |
| FLYN-13 (TEC-07) | T059, T063 |
| Frontend transversal (FLYN-1) | T020 a T024, T061, T062 |
| FLYN-7, FLYN-8 | Sin tareas (ya cumplidas) · FLYN-14: Validate |

## Notes
- `[P]` significa archivos distintos y sin dependencias pendientes.
- Cada tarea cita su FR, AC o invariante. Si un AC no tiene tarea, hay un hueco: revisarlo en TK-4.
- Hay que verificar que las pruebas fallen antes de implementar.
- Hay que evitar las tareas vagas y los conflictos por tocar el mismo archivo.
