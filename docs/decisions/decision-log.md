# Registro de decisiones

| ID | Decisión | Estado | Fecha | Origen |
|---|---|---|---|---|
| D-01 | Repositorio único nuevo (R1), con la estructura del PDF §5 | APROBADA | 2026-12-02 | Propietario |
| D-02 | Runtime Node.js: WSL o Windows (v22.17.1 solo en Windows) → Node 22 LTS en WSL vía nvm | APROBADA | 2026-12-02 | Propietario |
| D-03 | Docker no disponible en WSL; Docker Compose es una propuesta del stack → docker-ce en WSL + Docker Compose para PostgreSQL | APROBADA | 2026-12-02 | Propietario |
| D-04 | Estado de los repos `Flynext-backend`/`Flynext-frontend`: vacíos, con remoto GitHub | RESUELTA (informativa) | 2026-12-02 | APR-003 |
| D-05 | Cómo se distingue al actor "administrador o usuario espectador" de HU-4 | RESUELTA por D-18/D-20 | 2026-12-02 | Propietario |
| D-06 | Fijar Spec Kit en la v1.4.7 estable | APROBADA | 2026-12-02 | Propietario |
| D-07 | Autenticación de Codex sin verificar; necesaria antes de Implement → `codex login` del propietario antes de Implement | APROBADA y ejecutada (login verificado 2026-12-02) | 2026-12-02 | Propietario |
| D-08 | Verificar `specify init` en un sandbox antes del repo real | APROBADA y ejecutada | 2026-12-02 | Propietario |
| D-09 | Verificar en la documentación oficial cómo Codex lee AGENTS.md | APROBADA y verificada | 2026-12-02 | Propietario |
| D-10 | Repo en `/home/david/flynext/flynext/`; remoto GitHub más adelante | APROBADA | 2026-12-02 | Propietario |
| D-11 | Versionar una copia del PDF en `docs/source/` | APROBADA | 2026-12-02 | Propietario |
| D-12 | Conservar el sandbox del scratchpad (no borrarlo) | APROBADA | 2026-12-02 | Propietario |
| D-13 | Objetivo de accesibilidad WCAG 2.2 AA (constitución, principio IX) | APROBADA con APR-008 | 2026-12-02 | Propietario |
| D-14 | El administrador cambia el estado de los vuelos (FR-024) | APROBADA | 2026-12-02 | Propietario |
| D-15 | Dueño del bloqueo = usuario autenticado (sustituye a "sesión anónima") | APROBADA (revisada) | 2026-12-02 | Propietario |
| D-16 | Varios asientos por reserva | APROBADA | 2026-12-02 | Propietario |
| D-17 | "Agotado" automático cuando hay 0 asientos disponibles; reversible | APROBADA | 2026-12-02 | Propietario |
| D-18 | Login con roles cliente y administrador; usuarios semilla; sin registro | APROBADA | 2026-12-02 | Propietario |
| D-19 | Búsqueda pública; login al bloquear y confirmar | APROBADA | 2026-12-02 | Propietario |
| D-20 | Dashboard HU-4 visible para clientes autenticados y administrador | APROBADA | 2026-12-02 | Propietario |
| D-21 | El administrador cambia estados y ve el dashboard; no compra | APROBADA | 2026-12-02 | Propietario |
| D-22 | Máximo de asientos por reserva configurable, 4 por defecto | APROBADA | 2026-12-02 | Propietario |
| D-23 | Un temporizador por selección; los asientos expiran juntos | APROBADA | 2026-12-02 | Propietario |
| D-24 | Confirmación todo o nada; un código único por reserva | APROBADA | 2026-12-02 | Propietario |
| D-25 | Duración del bloqueo configurable, 5 min por defecto (PDF: ej. 5-10 min) | APROBADA | 2026-12-02 | Propietario |
| D-26 | Ante una desconexión, el bloqueo se mantiene hasta expirar | APROBADA | 2026-12-02 | Propietario |
| D-27 | Vuelo cancelado: se liberan los bloqueos y se impiden nuevos; las reservas confirmadas se mantienen | APROBADA | 2026-12-02 | Propietario |
| D-28 | FR-021 (liberar la selección) incluida; FR-022 (cuenta regresiva) excluida | APROBADA; parte reemplazada por D-66 (cuenta regresiva) | 2026-12-02 | Propietario |
| D-29 | Filtros de HU-1: solo origen, destino y fecha | APROBADA | 2026-12-02 | Propietario |
| D-30 | Pasajero por asiento + tarjeta ficticia validada en formato, sin almacenar; un número de prueba simula el rechazo | APROBADA | 2026-12-02 | Propietario |
| D-31 | Boleto en pantalla (código, vuelo, asientos, pasajeros, importe) | APROBADA | 2026-12-02 | Propietario |
| D-32 | Tarifa por vuelo; total = tarifa × número de asientos | APROBADA | 2026-12-02 | Propietario |
| D-33 | FR-022a: distinguir los asientos bloqueados por mí de los bloqueados por otros, sin cuenta regresiva | APROBADA; parte reemplazada por D-66 (cuenta regresiva) | 2026-12-02 | Propietario |
| D-34 | AMB-14: "tiempo real" = el cambio se ve sin recargar una vez confirmado por el servidor; sin métricas numéricas | APROBADA | 2026-12-02 | Propietario |
| D-35 | AMB-13: datos semilla → 6 vuelos (BOG↔MDE, BOG↔CTG, MDE↔CLO; fechas relativas al seed), aeronaves S 10×4 y M 20×6, 1 retrasado y 1 casi lleno, usuarios cliente1/cliente2/admin (ver `research.md` R10) | APROBADA; ampliada por D-67 | 2026-12-02 | Propietario |
| D-36 | Jira: reutilizar el proyecto team-managed existente `FLYN` "Flynext" (la clave FRS no existe) | APROBADA | 2026-12-02 | Propietario |
| D-37 | Workflow Jira sin modificar (To Do / In Progress / Done); la fase SDD se indica con etiquetas `sdd-*` | APROBADA | 2026-12-02 | Propietario |
| D-38 | Prioridad indicada con etiquetas `prioridad-p1` / `prioridad-p2` y el orden del backlog | APROBADA | 2026-12-02 | Propietario |
| D-39 | Remoto GitHub: repositorio nuevo `dmoyaa/flynext` (HTTPS), creado por el propietario | APROBADA | 2026-12-02 | Propietario |
| D-40 | Visibilidad del remoto: público desde ya (incluye el PDF versionado, D-11) | APROBADA | 2026-12-02 | Propietario |
| D-41 | Skills de terceros autorizadas: Impeccable + prisma-orm-setup + prisma-client-api (ver `docs/skills.md`) | APROBADA | 2026-12-02 | Propietario |
| D-42 | Hooks de Impeccable desactivados (Claude y Codex); subagentes `.claude/agents/impeccable-*` conservados; reactivación de hooks solo con APR | APROBADA | 2026-12-02 | Propietario |
| D-43 | `.specify/feature.json` se mantiene sin versionar (exclusión por defecto de Spec Kit) | APROBADA | 2026-12-02 | Propietario |
| D-44 | Research PL-3 R1–R9 aceptado: Angular 22.3 + NestJS 12.6 + TypeScript 6.0 + Prisma 7.10.1 (estable) + PostgreSQL 18 + Socket.IO 4.8; REST para mutaciones y Socket.IO para push; UPDATE condicional atómico + UNIQUE; expiración en BD con barrido y comprobación perezosa; JWT + roles + argon2; Compose solo para PostgreSQL (ver `research.md`) | APROBADA | 2026-12-02 | Propietario |
| D-45 | Zona horaria única `America/Bogota` para búsqueda y presentación; instantes en UTC en BD (antes PROPOSED_ASSUMPTION) | APROBADA | 2026-12-02 | Propietario |
| D-46 | Moneda única COP, importes enteros sin decimales (antes PROPOSED_ASSUMPTION) | APROBADA | 2026-12-02 | Propietario |
| D-47 | Pago simulado: Luhn (13–19 dígitos), vencimiento MM/AA vigente, CVV 3–4, titular no vacío; tarjeta de rechazo `4000 0000 0000 0002`; solo se guardan los últimos 4 dígitos (plan.md) | APROBADA | 2026-12-02 | Propietario |
| D-48 | Estado visible del vuelo derivado con precedencia Cancelado > Agotado > Retrasado > Programado; la API expone además `status` y `soldOut` (data-model.md) | APROBADA | 2026-12-02 | Propietario |
| D-49 | Una sola selección activa por cliente y vuelo; añadir asientos la amplía sin reiniciar el temporizador (índice único parcial; data-model.md) | APROBADA | 2026-12-02 | Propietario |
| D-50 | Contratos (PL-5b): mapa de asientos público con marca de propios solo con token; conteos del dashboard en room protegida `dashboard:{id}`; `PAYMENT_REJECTED` con HTTP 402; `lockedByUserId` opaco en eventos; evento `selection.ended` al dueño (ver `contracts/`) | APROBADA | 2026-12-02 | Propietario |
| D-51 | Dirección UX/UI (`docs/design/ux-ui.md`): paleta con contraste calculado, identidad de tablero de salidas / tarjeta de embarque, fuentes del sistema, mapa con roving tabindex, sin deshabilitar asientos por límite, debounce 2 s en anuncios del dashboard, confirmación al cancelar vuelo; se mantiene sin cuenta regresiva (D-33) | APROBADA; parte reemplazada por D-66 (cuenta regresiva) | 2026-12-02 | Propietario |
| D-52 | Arquitectura (PL-7): serialización de mutaciones por vuelo (lock de fila vía `seat_version`, orden vuelo → selección → asientos); comparaciones de expiración con `clock_timestamp()`; reintento de la confirmación ante colisión de código (máx. 3); emisión tras commit sin outbox (ADR-08); DTOs con class-validator (versión a fijar en Tasks) | APROBADA | 2026-12-02 | Propietario |
| D-53 | Tasks: `tasks.md` se redacta directamente siguiendo `.specify/templates/tasks-template.md`, sin invocar `/speckit-tasks` | APROBADA | 2026-12-02 | Propietario |
| D-54 | Jira en Tasks: sin incidencias nuevas; cada T-NNN se mapea a una incidencia FLYN existente (FLYN-3..FLYN-14) y cada incidencia recibe un comentario con su lista de tareas | APROBADA | 2026-12-02 | Propietario |
| D-55 | `JwtAuthGuard` propio con `JwtService`; sin `@nestjs/passport` ni `passport-jwt` | APROBADA | 2026-12-02 | Propietario |
| D-56 | Barrido de expiración con `setInterval` + barrido en `onApplicationBootstrap`; sin `@nestjs/schedule` | APROBADA | 2026-12-02 | Propietario |
| D-57 | Token JWT del frontend en `sessionStorage` (una sesión por pestaña; demo de 2 clientes en el mismo navegador) | APROBADA | 2026-12-02 | Propietario |
| D-58 | CI de FLYN-10 (T064): opcional, solo si sobra tiempo | APROBADA | 2026-12-02 | Propietario |
| D-59 | Claude Code es el responsable de Validate (PHASE 5) por decisión del propietario, en excepción a AGENTS.md §7 (que asigna Validate a Codex). Codex no escribe en el repositorio mientras Claude Code sea el agente activo (APR-056, APR-058) | APROBADA | 2026-12-02 | Propietario |
| D-60 | Dependencias añadidas en Implement: `@nestjs/cli` 12.0.15 (la 12.6.3 no existe), `@prisma/adapter-pg` 7.10.1, *overrides* `ws` 8.23.1 y `effect` 3.22.6, `class-validator` 0.14.2 y `class-transformer` 0.5.1, `ts-jest` 29.4.15, `supertest` 7.3.2 y `@types/supertest` 7.2.1; Jest en modo ESM (APR-039) | APROBADA | 2026-12-02 | Propietario |
| D-61 | `selection.ended` incluye `seatVersion` y se emite a la sala `user:{id}` (APR-039, T017) | APROBADA | 2026-12-02 | Propietario |
| D-62 | Vista previa de la cancelación para el administrador: `GET /api/flights/:id/status` (E15) (APR-043, T054) | APROBADA | 2026-12-02 | Propietario |
| D-63 | Sin lint ni formato en el scaffold manual: desviación aceptada de T007; se mantiene en Validate (APR-039, APR-066) | APROBADA | 2026-12-03 | Propietario |
| D-64 | El checkout normaliza el vencimiento a `MM/AA` (acepta `MMAA` y `MM/AAAA`) (APR-052, FLYN-15) | APROBADA | 2026-12-02 | Propietario |
| D-65 | Un fallo al publicar eventos después del commit se registra y no se propaga al cliente; los clientes se resincronizan por `seatVersion` (hallazgo D2, APR-066) | APROBADA | 2026-12-03 | Propietario |
| D-66 | El panel de selección y el checkout muestran el tiempo restante de la selección, calculado con `expiresAt` y `serverTime` (reloj de la BD) que devuelve la API; el servidor sigue siendo la única autoridad sobre la expiración. Avisos para lector de pantalla a 1:00 y 0:30; el último minuto se marca con texto, icono y color. Reemplaza la exclusión de la cuenta regresiva de D-28, D-33 y D-51 (APR-069, APR-070) | APROBADA | 2026-12-03 | Propietario |
| D-67 | El seed añade 10 vuelos diarios de hoy a hoy + 7 (fechas relativas al día de ejecución, hora de Bogotá) en las 4 ciudades actuales, con aeronaves S y M y tarifas de 150.000 a 235.000 COP; número `FN` + franja + día del año; se omiten las franjas ya pasadas y se conservan los 6 vuelos de D-35. Limitación aceptada: el número se repite al año siguiente (APR-072, APR-073) | APROBADA | 2026-12-03 | Propietario |
| D-68 | El campo de vencimiento del checkout inserta la barra mientras se escribe (`12` → `12/`, `4` → `04/`), con teclado numérico y hasta `MM/AAAA`; al borrar no vuelve a añadirla. Se mantiene la normalización de D-64 (APR-076) | APROBADA | 2026-12-03 | Propietario |
| D-69 | El panel de administración muestra un resumen de vuelos por estado (Programado, Retrasado, Cancelado y Agotado = sin asientos disponibles y no cancelado), con el total. Incluye los vuelos ya salidos. Alcance: todos los vuelos (por defecto) o según la búsqueda del panel (origen, destino y fecha). Lo calcula el servidor en `GET /api/flights/summary` (E16, solo ADMIN) y se recarga con cada `flight.updated` (APR-078) | APROBADA | 2026-12-03 | Propietario |
