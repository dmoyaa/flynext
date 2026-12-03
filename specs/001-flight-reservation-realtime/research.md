# Research técnico — 001 Flight Reservation Realtime

> PL-3 (APR-023). Versiones verificadas con `npm view` el 2026-12-02 (Node 22.23.5).
> Cada decisión: contexto → alternativas → recomendación → trazabilidad → riesgos. Sin métricas numéricas inventadas (D-34).
> **Estado: R1–R9 ACEPTADAS por el propietario el 2026-12-02 (D-44).**

## R1. Stack y estructura del repositorio
- **Contexto:** stack candidato del master prompt; un solo repositorio (D-01); 1 día de desarrollo.
- **Alternativas:** (a) Angular + NestJS + Prisma + PostgreSQL + Socket.IO; (b) React/Vite + Express; (c) un único framework full-stack.
- **Recomendación:** (a), con versiones fijadas:
  - Angular **22.3.x**, NestJS **12.6.x**, **TypeScript 6.0.x** (requisito de Angular; TS 7 no es compatible).
  - Prisma CLI y Client **7.10.1 estables** (no la RC 8.0.0 que hoy marca `latest`). La skill `prisma-orm-setup` usará sus referencias de v7 (`references/v7-postgresql.md`).
  - PostgreSQL **18** (`postgres:18-alpine`) y Socket.IO **4.8.x**.
  - Estructura: `backend/` y `frontend/`, cada uno con su `package.json`; `.nvmrc` = 22 en la raíz. Sin herramientas de monorepo (Nx/Turborepo), para evitar sobreingeniería (Constitución V).
- **Trazabilidad:** NFR-002, NFR-004, NFR-005; Constitución V, XIII.
- **Riesgos:** versiones mayores recientes; se mitiga con versiones exactas en el lockfile.

## R2. Mecanismo de tiempo real
- **Alternativas:** Socket.IO (WebSocket con fallback y reconexión); SSE (unidireccional, nativo); polling.
- **Recomendación:** **Socket.IO vía `@nestjs/platform-socket.io`**, solo para *push* servidor → cliente.
  - Las **mutaciones van por REST** (bloquear, liberar, confirmar, cambiar estado del vuelo): validación, autenticación, códigos de error y pruebas más simples.
  - **Rooms:** `flight:{id}` (mapa y dashboard de un vuelo) y `flights` (listados de búsqueda).
  - Los eventos se emiten **después del commit** de la transacción (Constitución IV).
  - Al conectar o reconectar, el cliente pide un **snapshot completo por REST** y aplica eventos posteriores. Así no se pierden cambios durante una desconexión (AC-032). Los eventos llevan un número de versión por vuelo para descartar los obsoletos.
- **Trazabilidad:** NFR-001 y NFR-002, AC-002, AC-012, AC-022, AC-023, AC-027, AC-032.
- **Riesgos:** desorden de eventos → versión por vuelo y snapshot de resincronización.

## R3. Concurrencia del bloqueo de asientos (cero doble reserva)
- **Alternativas:**
  - (a) **UPDATE condicional atómico** en una transacción;
  - (b) `SELECT … FOR UPDATE` (bloqueo pesimista ordenado por id);
  - (c) locks advisory de PostgreSQL;
  - (d) Redis (infraestructura extra).
- **Recomendación:** **(a) más restricciones de BD como red de seguridad**:
  - Una sola transacción: `UPDATE seat SET status='LOCKED', selection_id=$s WHERE flight_id=$f AND id = ANY($ids) AND (status='AVAILABLE' OR (status='LOCKED' AND expires_at <= now()))`.
  - Si las filas afectadas son menos que las pedidas → **rollback** (todo o nada: AC-003, AC-006).
  - En READ COMMITTED, PostgreSQL vuelve a evaluar el `WHERE` sobre filas modificadas de forma concurrente, así que **solo una transacción gana** cada asiento.
  - El vuelo no cancelado (AC-010) y el máximo de asientos (D-22) se comprueban en la misma transacción. La selección del usuario se bloquea con `FOR UPDATE` para serializar sus propias peticiones.
  - **Red de seguridad:** `booking_seat(seat_id) UNIQUE`. Aunque fallara la lógica, la BD rechaza que un asiento esté en dos reservas (BR-001).
  - Con Prisma: `$transaction` interactiva con `updateMany` (devuelve `count`), o `$queryRaw` para la condición con `now()`.
- **Trazabilidad:** BR-001, AC-003, AC-006, AC-007, AC-010; Constitución II y IV.
- **Riesgos:** deadlocks con varios asientos → actualización en un solo statement y orden por id.

## R4. Expiración de bloqueos
- **Alternativas:** (a) `expires_at` en BD con barrido periódico y comprobación perezosa; (b) `setTimeout` en memoria (se pierde al reiniciar); (c) Redis TTL; (d) `pg_cron`.
- **Recomendación:** **(a)**:
  - La selección guarda `expires_at = now() + TTL` (TTL configurable, 5 min por defecto; D-25), con **reloj de la BD** como única referencia.
  - Un **barrido periódico** en el backend (intervalo configurable) hace `UPDATE … WHERE status='LOCKED' AND expires_at <= now() RETURNING …`, libera los asientos y emite los eventos.
  - **Comprobación perezosa:** cualquier bloqueo o confirmación trata un lock expirado como libre o no válido, aunque el barrido no haya pasado todavía.
  - **Robusto ante reinicios:** el estado vive en la BD, y el barrido se ejecuta también al arrancar.
- **Trazabilidad:** AC-004, AC-013; D-25 y D-26; supuesto del reloj del servidor.
- **Riesgos:** un retraso del barrido solo afecta a la notificación; la corrección la garantiza la comprobación perezosa.

## R5. Carrera entre confirmación y expiración
- **Recomendación:** confirmación en **una sola transacción**:
  1. `SELECT selection … FOR UPDATE`;
  2. verificar dueño (AC-017), estado ACTIVE, `expires_at > now()` (AC-013) y vuelo no cancelado (AC-019);
  3. `UPDATE seat SET status='OCCUPIED' WHERE selection_id=$s AND status='LOCKED'` (count = n);
  4. `INSERT booking` (código único) y `booking_seat` (UNIQUE);
  5. selección → CONFIRMED.
  - El barrido usa las mismas condiciones, así que **exactamente uno gana** (AC-018).
  - **Doble confirmación** (AC-014): la segunda petición encuentra la selección en CONFIRMED y devuelve la misma reserva (idempotente).
  - **Pago simulado** (D-30): se valida el formato antes de la transacción. La tarjeta de prueba de rechazo devuelve un error sin cambiar estado, y el bloqueo sigue vigente hasta expirar.
- **Trazabilidad:** AC-011 a AC-019; BR-003 a BR-007.

## R6. Código de reserva único
- **Recomendación:** código aleatorio corto, legible y sin caracteres ambiguos (base32 Crockford, de `crypto.randomBytes`), más una restricción **`UNIQUE`**. Si hay colisión, se reintenta un número acotado de veces dentro de la transacción.
- **Trazabilidad:** FR-021, AC-011.

## R7. Autenticación y roles
- **Alternativas:** JWT Bearer; sesión con cookie (implica CSRF); proveedor externo (fuera de alcance).
- **Recomendación:**
  - **JWT** (`@nestjs/jwt`) con duración configurable; en el cliente, en memoria o `sessionStorage`.
  - `JwtAuthGuard` y `RolesGuard` (`CLIENT`, `ADMIN`) en REST.
  - En Socket.IO, el token va en el *handshake* para las rooms protegidas (dashboard: AC-029). La búsqueda es pública (D-19).
  - Contraseñas de los usuarios semilla con **argon2**. Si su módulo nativo da problemas en WSL, se usaría `bcryptjs`, en JS puro.
- **Trazabilidad:** FR-001 a FR-003, D-18 a D-21, AC-008, AC-024, AC-029; NFR-008.

## R8. Estrategia de pruebas (Constitución VII)
- **Backend (Jest), integración contra PostgreSQL real** (BD de pruebas en Compose):
  - **Concurrencia:** N peticiones simultáneas sobre el mismo asiento → exactamente 1 éxito (SC-001). Confirmaciones simultáneas → 1 reserva (AC-014).
  - **Expiración:** TTL corto configurable en pruebas; tras expirar, el asiento queda libre y la confirmación falla (AC-004, AC-013).
  - **Carrera entre confirmación y expiración:** un único resultado (AC-018).
  - **Tiempo real:** 2 clientes `socket.io-client`; A bloquea y B recibe el evento (AC-002).
- **Unitarias:** reglas de dominio (máximo de asientos, validación de tarjeta, código).
- **E2E (Playwright, P2):** dos contextos de navegador sobre el flujo HU-02 → HU-03.
- **Trazabilidad:** SC-001 a SC-005, NFR-007; FLYN-11.

## R9. Reproducibilidad y ejecución local
- **Alternativas:**
  - (a) Compose **solo para PostgreSQL**, y backend y frontend con `npm` (Node 22 vía `.nvmrc`);
  - (b) **todo en Compose** (Dockerfiles de backend y frontend): el evaluador solo necesita Docker;
  - (c) sin Docker.
- **Recomendación:** **(a)** para el desarrollo, que es más simple y rápido de iterar, **más un perfil opcional de Compose para todo el stack si sobra tiempo**. El README documentará (a) como camino principal (PDF §5, NFR-005).
- **Riesgos:** el evaluador necesita Node 22 → `.nvmrc` y requisitos claros en el README.

## R10. Datos semilla (D-35) y convenciones (D-45, D-46)
- **Vuelos:** 6, de una aerolínea ficticia, en rutas de demostración BOG↔MDE, BOG↔CTG y MDE↔CLO.
  - *Propuesta de detalle:* las fechas son **relativas al momento de ejecutar el seed** (de hoy+1 a hoy+3), para que la demo tenga siempre vuelos futuros.
- **Programación ampliada (D-67):** además de los 6 vuelos, 10 vuelos diarios de hoy a hoy + 7 entre BOG, MDE, CTG y CLO (06:00 a 20:00), número `FN` + franja + día del año (p. ej., FN3339). Repetir el seed otro día añade los días que faltan sin duplicar.
- **Aeronaves:** 2 tipos.
  - **S:** 10 filas × 4 asientos (A–D) = 40 asientos.
  - **M:** 20 filas × 6 asientos (A–F) = 120 asientos.
- **Estado inicial:**
  - la mayoría, Programado;
  - 1 Retrasado;
  - 1 vuelo de tipo S **casi lleno**, con reservas semilla, para demostrar el paso a "Agotado" (D-17).
- **Tarifa:** una por vuelo, en COP y en enteros (D-32, D-46).
- **Usuarios:** `cliente1` y `cliente2` (rol CLIENT) y `admin` (rol ADMIN).
  - Las contraseñas son de demo y se documentan en el README (NFR-008).
  - Se guardan con hash argon2 (R7).
- **Seed idempotente** (se puede volver a ejecutar), con el mecanismo de seed de Prisma.
- **Zona horaria:** `America/Bogota` para mostrar horarios y filtrar por fecha; UTC en la BD (D-45).

## Anexo — versiones verificadas (2026-12-02)

| Paquete | Versión | engines.node |
|---|---|---|
| @angular/core / @angular/cli | 22.3.2 / 22.3.0 | ^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0 (TS `>=6.0 <6.1`) |
| typescript | 6.0.x (fijada; `latest` = 7.0.2, incompatible con Angular 22.3) | — |
| @nestjs/core, websockets, platform-socket.io | 12.6.3 | >= 20 |
| socket.io / socket.io-client | 4.8.4 | >=10 |
| prisma / @prisma/client | 7.10.1 (estable; `latest` del CLI = 8.0.0-rc.36) | ^20.19 \|\| ^22.12 \|\| >=24.0 |
| @nestjs/jwt / @nestjs/passport | 12.0.5 / 12.0.2 | — |
| argon2 | 0.45.2 | >=16.17.0 |
| jest / @playwright/test | 30.5.2 / 1.65.2 | ^22.0.0 / >=20 |
| postgres (imagen) | 18-alpine (manifest verificado, amd64) | — |
