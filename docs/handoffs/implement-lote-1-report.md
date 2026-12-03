# APR-039 · Informe de revisión del lote 1

- **Estado del informe** `VERIFIED`
- **Fase** Implement · Setup y Foundational
- **Agente** Codex

## Alcance y resultado

APR-039 autorizó T001–T024, las comprobaciones locales y la actualización de los registros. El checkpoint funcional de este lote pasó con evidencia de T010, T011 y T018. PostgreSQL confirmó las dos restricciones de T010, dos ejecuciones del seed conservaron los registros y el backend sirvió salud, autenticación y Socket.IO en un mismo puerto.

El propietario validó T010–T024 y aprobó la revisión de conjunto de APR-039. Las decisiones constan en el [registro de auditoría](../governance/audit-log.md).

## Tareas y evidencias

| Tarea | Resultado y evidencia | Archivos principales |
|---|---|---|
| T001 | Node 22 fijado y exclusiones de dependencias, compilados, cobertura, informes de pruebas y archivos de entorno presentes. | `.nvmrc`, `.gitignore` |
| T002 | PostgreSQL 18 para desarrollo y pruebas en loopback, con volumen de desarrollo y almacenamiento efímero para pruebas. El servicio de pruebas se usó en T010–T019. | `docker-compose.yml` |
| T003 | Scaffold manual de NestJS con TypeScript estricto. El backend compiló y arrancó. | `backend/nest-cli.json`, `backend/tsconfig.json`, `backend/src/main.ts` |
| T004 | Scaffold manual de Angular con rutas, componentes standalone y TypeScript estricto. La instalación desde lockfile y la compilación constan en el registro de T006. | `frontend/angular.json`, `frontend/tsconfig.json`, `frontend/src/main.ts` |
| T005 | Dependencias del backend instaladas desde lockfile en WSL. Pasaron la compilación, la comprobación de Argon2 y el arranque del CLI Prisma 7.10.1. | `backend/package.json`, `backend/package-lock.json` |
| T006 | Instalación desde lockfile y compilación del frontend correctas en WSL. Socket.IO Client 4.8.4 y Playwright 1.65.2 fijados. | `frontend/package.json`, `frontend/package-lock.json` |
| T007 | `start:dev` definido. El seed y los tres scripts de pruebas se ejecutaron correctamente en T011 y T019. El propietario aceptó la ausencia de configuración de lint y formato. | `backend/package.json` |
| T008 | Ejemplo de entorno con las variables de configuración del plan. | `backend/.env.example` |
| T009 | Esquema con los siete modelos, claves e índices, y generación exitosa de Prisma Client 7.10.1. | `backend/prisma/schema.prisma` |
| T010 | Índice parcial único y válido para selecciones activas y CHECK validado para la coherencia del bloqueo. Comprobación de solo lectura en los catálogos de `flynext_test`. | `backend/prisma/migrations/` |
| T011 | Dos ejecuciones conservaron datos e identificadores de siete tablas. Tres usuarios con Argon2, dos aeronaves, seis vuelos, 480 asientos y nueve reservas semilla. | `backend/prisma/seed.ts`, `backend/prisma.config.ts`, `README.md` |
| T012 | Ocho configuraciones inválidas o incompletas se rechazaron con diagnóstico. La configuración válida arrancó con la cabecera CORS esperada. | `backend/src/config/` |
| T013 | Se comprobó `READ COMMITTED`, publicación después del commit y ausencia de publicación tras rollback. | `backend/src/prisma/` |
| T014 | Las pruebas HTTP confirmaron validación global, preservación de detalles de conflicto y respuesta genérica ante errores internos. | `backend/src/common/` |
| T015 | Antes de T016, los seis casos HTTP devolvieron 404 y la suite unitaria se detuvo al importar el guard que aún no existía. | `backend/test/unit/auth.spec.ts`, `backend/test/integration/auth.spec.ts` |
| T016 | Login con Argon2, JWT HS256, `/api/auth/me` y guards. Las dos suites de autenticación pasaron 12 pruebas. | `backend/src/auth/` |
| T017 | Tres clientes Socket.IO confirmaron handshake, acuses y entrega por sala. El propietario aprobó incluir `seatVersion` en `selection.ended`. | `backend/src/realtime/` |
| T018 | En el mismo puerto pasaron salud, login y `/me`, suscripción al dashboard y CORS por polling y WebSocket. | `backend/src/main.ts`, `backend/src/configure-app.ts`, `backend/src/health.controller.ts` |
| T019 | Los scripts permanentes de Jest pasaron 6 pruebas unitarias, 6 de integración y 1 de tiempo real. El setup ejecutó `prisma migrate deploy` sobre la base de pruebas, donde la migración ya estaba aplicada. | `backend/jest*.config.ts`, `backend/test/helpers/` |
| T020 | Angular enlazó la hoja global compilada con los 16 tokens de color, foco con separación de 2 px y movimiento reducido. | `frontend/src/styles/global.css`, `frontend/angular.json` |
| T021 | Prueba en Node del almacenamiento por pestaña, restauración, Bearer limitado a la API, errores y guards. | `frontend/src/app/core/auth/` |
| T022 | Socket.IO en loopback y snapshots controlados confirmaron acuse, buffer, descarte, huecos, reconexión y cambio de token. | `frontend/src/app/core/realtime/` |
| T023 | Siete rutas, cabecera, indicador y login. La prueba en Node comprobó permisos, envío único y retorno seguro. Las otras seis rutas tienen vistas provisionales. | `frontend/src/app/app.routes.ts`, `frontend/src/app/app.component.ts`, `frontend/src/app/shell/` |
| T024 | Seis componentes compartidos compilados. La prueba en Node comprobó precedencia de estados, salidas, variantes del esqueleto y devolución del foco con un elemento simulado. | `frontend/src/app/shared/` |

## Comandos y herramientas

- `npm ci --ignore-scripts` en WSL para reproducir los lockfiles. La revisión de cierre comprobó que las dependencias directas de ambos manifiestos coinciden con sus lockfiles y que ambos resuelven TypeScript 6.0.3.
- `npm run build` en backend y `NG_CLI_ANALYTICS=false npm run build` en frontend.
- `prisma generate`, `prisma migrate deploy` y dos ejecuciones de `npm run prisma.seed`. La comprobación de T010 usó el `psql` de `flynext-postgres-test-1` dentro de una transacción de solo lectura.
- `npm test -- --runInBand`, `npm run test:integration -- --runInBand` y `npm run test:realtime -- --runInBand` en backend.
- Node, NestJS, Angular, PostgreSQL, Docker Compose, Prisma, Jest y Socket.IO para ejecución y verificación. Se consultaron las skills autorizadas `prisma-client-api` e `impeccable`.
- `git status --short` y `git diff --check` durante la revisión. El segundo comando pasó para los cambios rastreados.

## Desviaciones y revisión pendiente

- Los errores `EAI_AGAIN` en el entorno de Codex llevaron al scaffold manual autorizado y a ejecutar las instalaciones desde WSL. El propietario aceptó la ausencia de lint y formato como desviación de T007.
- T023 y T024 fueron validadas con compilación y pruebas en Node. La revisión del render y el teclado en navegador queda para T061.
- El README registra el procedimiento del seed y sus usuarios. Sus secciones de estado y ejecución local aún contienen textos de fases anteriores y requieren actualización.
- El checkpoint funcional comprobado cubre arranque, seed, login y socket. La concurrencia de reservas y la expiración pertenecen a los lotes de historias posteriores.

APR-039 quedó cerrada tras la aprobación del informe y la aceptación de la desviación de T007 por el propietario.
