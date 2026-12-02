# Implementation Plan: Sistema de reservas de vuelos en tiempo real

**Branch**: `main` (repositorio único; sin rama de feature) | **Date**: 2026-12-02 | **Spec**: `specs/001-flight-reservation-realtime/spec.md`

**Input**: Feature specification `specs/001-flight-reservation-realtime/spec.md` (VERIFIED) · Research `research.md` (D-44)

**Note**: redactado directamente por Claude Code siguiendo `.specify/templates/plan-template.md` (APR-025), sin invocar `/speckit-plan`.

## Summary

Prototipo web para buscar vuelos (HU-01), bloquear temporalmente asientos en un mapa interactivo (HU-02), confirmar la reserva con pago simulado y código único (HU-03), y ver la ocupación en un dashboard (HU-04). Todo cambio confirmado por el servidor se difunde a los clientes conectados sin recargar.

**Enfoque técnico (research R1–R10):**
- Backend NestJS con PostgreSQL vía Prisma como **única fuente de verdad**.
- Mutaciones por REST. Difusión por Socket.IO **después del commit**.
- Bloqueo atómico multi-asiento mediante `UPDATE` condicional en una transacción, con restricciones `UNIQUE` como red de seguridad.
- Expiración basada en `expires_at` y el reloj de la BD, con barrido periódico y comprobación perezosa.
- Confirmación en una única transacción, idempotente.
- Frontend Angular.

## Technical Context

**Language/Version**: TypeScript 6.0.x (fijada; Angular 22.3 exige `>=6.0 <6.1`) sobre Node.js 22 LTS (22.23.5, vía nvm; `.nvmrc`).

**Primary Dependencies**:
- Backend: NestJS 12.6.x (`@nestjs/core`, `@nestjs/websockets`, `@nestjs/platform-socket.io`, `@nestjs/jwt`; sin `@nestjs/passport` ni `@nestjs/schedule`: D-55, D-56), Prisma 7.10.1 (CLI y Client), Socket.IO 4.8.x, argon2 0.45.x, class-validator/class-transformer (versión en Tasks, D-52).
- Frontend: Angular 22.3.x y `socket.io-client` 4.8.x.

**Storage**: PostgreSQL 18 (`postgres:18-alpine`, Docker Compose). Instantes en UTC; presentación en `America/Bogota` (D-45).

**Testing**:
- Jest 30.x: unitarias, e integración contra PostgreSQL real (BD de pruebas en Compose), y pruebas de tiempo real con 2 clientes `socket.io-client`.
- Playwright 1.65.x: E2E con 2 contextos de navegador (P2).

**Target Platform**: ejecución local en Linux/WSL2 (Ubuntu 26.04) con Node 22 y Docker Engine 29 / Compose v5. Navegadores de escritorio modernos.

**Project Type**: aplicación web (frontend SPA + backend API/WebSocket).

**Performance Goals**: no se fijan métricas numéricas (D-34). El criterio es funcional: los cambios se ven sin recargar una vez confirmados por el servidor (NFR-001).

**Constraints**:
- 1 día de desarrollo.
- Cero doble reserva (Constitución II).
- El servidor es la única autoridad (Constitución IV).
- Accesibilidad WCAG 2.2 AA (D-13).
- Pago siempre simulado; nunca se almacena el número completo de la tarjeta.
- Ejecución reproducible siguiendo solo el README.

**Scale/Scope**: datos semilla de 6 vuelos, 2 tipos de aeronave (40 y 120 asientos) y 3 usuarios (R10). Demo con 2 o más clientes simultáneos.

**Configuración** (variables de entorno, con `.env.example` versionado y sin secretos reales):

| Variable | Propósito | Valor por defecto |
|---|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL | Apunta al servicio de Compose |
| `JWT_SECRET` | Firma del JWT | Placeholder de desarrollo en `.env.example` |
| `JWT_TTL` | Duración del token | Configurable |
| `LOCK_TTL_SECONDS` | Duración de la selección (D-25) | 300 |
| `MAX_SEATS_PER_SELECTION` | Máximo de asientos por selección (D-22) | 4 |
| `SWEEP_INTERVAL_MS` | Intervalo del barrido de expiración (R4) | Configurable |
| `CORS_ORIGIN` | Origen del frontend | `http://localhost:4200` |

**Pago simulado (PROPUESTA de detalle, D-30):**
- **Validación de formato:** número de 13 a 19 dígitos con dígito de control Luhn; vencimiento `MM/AA` no vencido; CVV de 3 o 4 dígitos; nombre del titular no vacío.
- **Tarjeta de rechazo:** `4000 0000 0000 0002` (convención habitual de las pasarelas de prueba) devuelve "pago rechazado" sin cambiar estado.
- **Lo que se guarda:** solo los últimos 4 dígitos y el resultado.

## Constitution Check

*GATE: verificado antes y después del diseño (research + data-model).*

| Principio | Verificación en el diseño | Estado |
|---|---|---|
| 0. Autoridad humana | Plan redactado y escrito con APR; decisiones D-44 a D-46 del propietario | PASS |
| I. SDD | Plan derivado de la spec VERIFIED y del research aceptado; sin código | PASS |
| II. Cero double booking (NON-NEGOTIABLE) | UPDATE condicional atómico (R3) + `UNIQUE(booking_seat.seat_id)` + `UNIQUE(booking.selection_id)` + confirmación transaccional (R5) | PASS |
| III. Tiempo real | Socket.IO con rooms por vuelo; snapshot al (re)conectar; versión por vuelo (R2) | PASS |
| IV. Autoridad del servidor | Reglas en transacciones del backend; eventos tras el commit; reloj de la BD (R4) | PASS |
| V. Simplicidad | Dos proyectos (`backend/`, `frontend/`); sin monorepo tooling, Redis ni colas; Compose solo para la BD | PASS |
| VI. Calidad y mantenibilidad | Módulos NestJS por dominio; TypeScript estricto; errores explícitos con códigos | PASS |
| VII. Testing (NON-NEGOTIABLE) | Integración de concurrencia, expiración y carrera; tiempo real entre 2 clientes (R8) | PASS |
| VIII. Seguridad y privacidad | JWT y roles; argon2; tarjeta no almacenada (solo últimos 4); `.env` no versionado | PASS |
| IX. UX y accesibilidad | WCAG 2.2 AA; estados no solo por color; indicador de conexión (FR-029); dirección UX/UI en PL-6 | PASS (detalle en PL-6) |
| X. Transparencia IA | `docs/ia.md` se actualiza con los hechos de Plan | PASS |
| XI. Trazabilidad | FR/AC/BR referenciados en research, data-model y contracts; Jira FLYN | PASS |
| XII. Gobernanza entre agentes | Handoff a Codex solo con `tasks.md` aprobado y APR para Codex | PASS |
| XIII. Entrega reproducible | `.nvmrc`, versiones exactas en lockfiles, Compose para PostgreSQL, README | PASS |
| XIV. Skills y dependencias | Solo dependencias justificadas en el research; skills autorizadas en `docs/skills.md` | PASS |

## Project Structure

### Documentation (this feature)

```text
specs/001-flight-reservation-realtime/
├── spec.md              # Especificación (VERIFIED)
├── research.md          # PL-3/PL-4 (D-44 a D-46)
├── plan.md              # Este archivo
├── data-model.md        # PL-5a
├── quickstart.md        # PL-5b
├── contracts/           # PL-5b (REST + eventos Socket.IO)
└── tasks.md             # Fase Tasks (no se crea en Plan)
```

### Source Code (repository root)

```text
.nvmrc                       # 22
docker-compose.yml           # postgres (dev) + postgres-test
.env.example                 # sin secretos reales
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/          # incluye SQL para el índice único parcial
│   └── seed.ts              # idempotente (R10)
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/              # validación de variables de entorno
│   ├── prisma/              # PrismaService
│   ├── auth/                # login, JWT, JwtAuthGuard, RolesGuard
│   ├── flights/             # búsqueda, detalle, cambio de estado (admin)
│   ├── seats/               # mapa de asientos y conteos
│   ├── selections/          # bloquear / liberar (transacciones R3)
│   ├── bookings/            # confirmar (R5), pago simulado, código (R6)
│   ├── expiration/          # barrido periódico (R4)
│   ├── realtime/            # gateway Socket.IO, rooms y emisión tras commit
│   └── common/              # errores de dominio, filtros, DTO
└── test/
    ├── unit/
    ├── integration/         # concurrencia, expiración, carrera (BD real)
    └── realtime/            # 2 clientes socket.io-client
frontend/
├── src/app/
│   ├── core/                # auth, cliente HTTP, interceptor, guards, servicio de tiempo real
│   ├── features/
│   │   ├── search/          # HU-01
│   │   ├── flight/          # mapa de asientos y selección (HU-02)
│   │   ├── checkout/        # pasajeros y pago simulado (HU-03)
│   │   ├── ticket/          # boleto en pantalla (HU-03)
│   │   ├── dashboard/       # ocupación (HU-04)
│   │   ├── admin/           # cambio de estado de vuelos
│   │   └── login/
│   └── shared/              # componentes de UI accesibles
└── e2e/                     # Playwright (P2)
```

**Structure Decision**: aplicación web con dos proyectos independientes, `backend/` y `frontend/` (R1), cada uno con su `package.json` y su lockfile. PostgreSQL corre en Docker Compose; backend y frontend se ejecutan con npm (R9).

## Complexity Tracking

| Elemento | Por qué es necesario | Alternativa más simple descartada porque |
|---|---|---|
| Índice único **parcial** (una sola selección ACTIVE por usuario y vuelo) creado con SQL en la migración | Prisma no expresa índices parciales en el schema; garantiza en BD la regla de un temporizador por selección (D-23) | Validarlo solo en código deja una ventana de carrera |
| Campos de bloqueo **desnormalizados** en el asiento (`selection_id`, `locked_by_user_id`, `lock_expires_at`) | Permiten el UPDATE condicional atómico de un solo statement (R3) y distinguir los asientos propios (FR-015) sin joins | Consultar siempre la selección complica la condición atómica y el mapa |
| `seat_version` por vuelo | Ordenar y descartar eventos obsoletos en el cliente (R2) | Sin versión, un evento tardío puede revertir el estado visible |
