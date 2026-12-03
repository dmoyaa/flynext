# Estado actual del proyecto

- **Actualizado:** 2026-12-03 (APR-079)
- **Fase SDD activa:** PHASE 4 — IMPLEMENT cerrada. Lote 5 (T059–T065) cerrado (VERIFIED, APR-045). PHASE 5 — VALIDATE en curso: plan VAL-0..VAL-7 (APR-057), VAL-0 (APR-058), VAL-1 (APR-059: 23 suites, 80 pruebas en verde) VAL-2 (APR-060: matriz en `validate-checklist.md`) VAL-3 (APR-062/063: demo con capturas; AC ✔ 30, ◐ 2) VAL-4 (APR-064/065: README, ia.md y architecture.md) y VAL-5 (APR-066: D2 corregido, AC 32/32, contratos y D-60 a D-65) completados. Pendientes: VAL-6 (informe, gate, Jira y commit) y VAL-7 (sustentación). Lote 4 (T048–T058) cerrado (VERIFIED, APR-043). Lote 3 (T038–T047) cerrado (VERIFIED, APR-041) y checkpoint del MVP P1 validado. Lote 2 (T025–T037) cerrado (VERIFIED, APR-040). Lote 1 (T001–T024) cerrado (VERIFIED, APR-039). PHASE 3 — TASKS cerrada (VERIFIED, gate 16/16, APR-037). PHASE 2 — PLAN cerrada (VERIFIED, gate 18/18, APR-031). PHASE 1 — SPECIFY cerrada (VERIFIED).
- **Agente activo:** Claude Code (transferido en APR-048; continúa por decisión del propietario en APR-056). Codex no escribe en el repositorio.
- **Último APR:** APR-079 (EXECUTED; capturas D1–D10 con el diseño nuevo, con commit y push). APR-078 VERIFIED. APR-077 EXECUTED (guion de sustentación). APR-076 VERIFIED; APR-075 EXECUTED (push `2b8b84c`). Pendientes: capturas con el diseño nuevo y VAL-6. APR-068, APR-069 y APR-072 EXECUTED. APR-048 a APR-067 y APR-070 a APR-074 VERIFIED. `origin/main` en `1d59390` (rediseño del propietario). APR-047 VERIFIED (cierre de Implement, commit `1cd00cf`). APR-045 y APR-046 VERIFIED. APR-042 y APR-044 conservan `PENDING_REVIEW`.

## Completado
- Entorno inspeccionado; PDF analizado (4 páginas); herramientas verificadas.
- Spec Kit v1.4.7 inicializado con las integraciones claude y codex.
- Gobernanza compartida: AGENTS.md, CLAUDE.md y registros.
- Constitución v1.0.0 ratificada.
- Análisis funcional (Actividad 7) y Clarify (Actividad 8) VERIFIED; decisiones D-14 a D-34.

- Especificación `specs/001-flight-reservation-realtime/spec.md` VERIFIED (APR-010).
- Jira: backlog creado en FLYN (FLYN-1..14), mapeo en `docs/jira-mapping.md` (APR-012, VERIFIED). Decisiones D-36 a D-38.
- Documentos iniciales (ia, architecture, README) — APR-013 (VERIFIED).
- Correcciones de redacción (FR-021, nota Jira, FLYN-6), quality gate e informe final `docs/handoffs/specify-report.md` — APR-014 (VERIFIED).
- Specify cerrada — gate 27/27 (VALIDO GATE SPECIFY, 2026-12-02).
- Línea base versionada: commit `1dab499` (APR-016). Remoto público `https://github.com/dmoyaa/flynext` (APR-017; D-39, D-40).
- PL-1 entorno (APR-019/020): Node v22.23.5 + npm 10.9.9 (nvm 0.41.0) en WSL; Docker 29.10.1 + Compose v5.8.1 en WSL. Codex con login (D-07).
- PL-2 skills verificadas (APR-021) e instaladas (APR-022): Impeccable 4.13.0 (hooks desactivados, telemetría off) + prisma-orm-setup y prisma-client-api (commit 8bc720f). D-41, D-42.
- PL-3 research aceptado (APR-023, D-44): `specs/001-flight-reservation-realtime/research.md`.
- PL-4 (APR-024): datos semilla D-35 (research R10), zona horaria D-45, moneda D-46; spec sin PROPOSED_ASSUMPTION.
- PL-5a (APR-025): `plan.md` y `data-model.md`; D-47 a D-49.
- PL-5b (APR-026): `contracts/rest-api.md`, `contracts/realtime-events.md`, `quickstart.md`; D-50.
- PL-6 (APR-027): `docs/design/ux-ui.md`; D-51.
- PL-7 (APR-028): `docs/architecture.md` completo; D-52.
- PL-8 (APR-029): FLYN-8 → Done en Jira.
- PL-9 (APR-030): gate de Plan (18 criterios: 15 VERIFIED, 3 PENDING_REVIEW) e informe `docs/handoffs/plan-report.md`; `docs/ia.md` actualizado.
- Plan cerrada — gate 18/18 (VALIDO GATE PLAN, 2026-12-02; APR-031). Informe `docs/handoffs/plan-report.md` VERIFIED.
- TK-1 (APR-032): inicio de PHASE 3 — TASKS; D-53, D-54.
- TK-2 (APR-033): `specs/001-flight-reservation-realtime/tasks.md` (T001–T065); D-55 a D-58.
- TK-3 (APR-034): 10 comentarios en Jira con la lista de tareas por incidencia (D-54).
- TK-4 (APR-035): consistencia verificada; cobertura completa FR/AC/SC/E/eventos/I tras corregir FR-028 e I8.
- TK-5 (APR-036): gate de Tasks (16 criterios: 13 VERIFIED, 3 PENDING_REVIEW), `docs/handoffs/tasks-report.md`, `docs/handoffs/codex-handoff.md`; `docs/ia.md` actualizado.
- Tasks cerrada — gate 16/16 (VALIDO GATE TASKS, 2026-12-02; APR-037). Informe `docs/handoffs/tasks-report.md` VERIFIED.

## Estado del lote 1 (APR-039)
- T001, T002 y T008: archivos escritos.
- T003: scaffold manual del backend compilado. T004: scaffold manual del frontend instalado desde el lockfile y compilado en WSL según la evidencia de T006.
- T005: dependencias instaladas desde el lockfile en WSL; compilación, prueba de argon2 y arranque del CLI Prisma comprobados. T006: dependencias del frontend instaladas desde el lockfile y compilación exitosa en WSL. T007: script de arranque presente, seed comprobado en T011 y tres scripts de pruebas comprobados en T019. El propietario aceptó la falta de configuración de lint y formato en el scaffold manual.
- T009: esquema Prisma presente y cliente generado en T011. T010: migración aplicada por el propietario y validada tras comprobar el índice único parcial y el CHECK en `flynext_test`.
- T011: seed idempotente validado por el propietario tras dos ejecuciones con registros idénticos en siete tablas de PostgreSQL de pruebas.
- T012: módulo de configuración validado por el propietario. Pasaron la compilación, ocho casos de configuración inválida o incompleta y el arranque HTTP con CORS.
- T013: servicio Prisma validado por el propietario. Se comprobó `READ COMMITTED`, publicación después del commit y ausencia de publicación en rollback en `flynext_test`.
- T014: manejo de errores y validación global validados por el propietario tras la compilación y las pruebas HTTP.
- T015: pruebas de autenticación escritas antes de T016. El propietario validó la evidencia: seis casos HTTP devolvieron 404 por rutas ausentes y la suite unitaria se detuvo al importar el guard pendiente.
- T016: autenticación validada por el propietario. Compilación correcta y 12 pruebas de T015 en verde contra `flynext_test`.
- T017: gateway y publicador de Socket.IO validados por el propietario tras la compilación y una prueba de salas con tres clientes.
- T018: prefijo REST, salud y CORS validados por el propietario. Pasó la prueba integrada de arranque, login y Socket.IO contra `flynext_test`, donde ya se validó el seed en T011.
- T019: infraestructura de pruebas validada por el propietario. Pasaron 6 pruebas unitarias, 6 de integración y 1 de tiempo real con las configuraciones permanentes de Jest.
- T020: tokens y estilos globales de Angular validados por el propietario tras comprobar el CSS compilado.
- T021: autenticación del frontend validada por el propietario tras la compilación y una prueba en Node del servicio, interceptor y guards.
- T022: servicio de tiempo real del frontend validado por el propietario tras la compilación y una prueba en loopback con Socket.IO y snapshots controlados.
- T023: shell, rutas y login validados por el propietario tras la compilación y una prueba en Node. Revisión visual en escritorio y móvil pendiente por falta de navegador.
- T024: seis componentes compartidos validados por el propietario tras la compilación y una prueba en Node. Revisión visual y de teclado en navegador pendiente.
- El propietario aprobó el [informe de lote](implement-lote-1-report.md) y el cierre de APR-039. La revisión visual y de teclado de T023 y T024 queda para T061.
- Restricción del entorno: Codex obtuvo `EAI_AGAIN` con `registry.npmjs.org` y `binaries.prisma.sh`. WSL pudo instalar desde npm y ejecutar Prisma con su motor de esquema.

## Estado del lote 2 (APR-040)
- T025–T029: línea base de 15 fallos esperados y repetición con los 15 casos en verde contra `flynext_test`, ambas validadas por el propietario. La prueba de concurrencia obtuvo un bloqueo y nueve rechazos de diez peticiones.
- T030–T031: detalle público del vuelo, mapa de asientos y precedencia de estado validados por el propietario. Pasaron la compilación, 6 pruebas unitarias y 2 de integración.
- T032–T035: expiración, bloqueo, liberación y barrido validados por el propietario después de ejecutar las cinco suites de US1.
- T036–T037: pantalla de vuelo y comportamiento sin conexión validados. Pasaron las compilaciones, la prueba de frontend en Node y las 36 pruebas de backend.
- Checkpoint US1: demo y revisión visual y de teclado validadas en dos sesiones de Chromium. Se confirmó bloqueo, conflicto 409, expiración, liberación y reconexión sin recargar. El propietario validó la corrección del aviso «Reconectado», aprobó el [informe del lote 2](implement-lote-2-report.md) y autorizó el cierre.

## Estado del lote 3 (APR-041)
- T038–T042: línea base validada. Las unitarias se detuvieron al importar las utilidades pendientes y las pruebas HTTP devolvieron 404 antes de implementar E10. Tras la implementación pasaron 18 unitarias, 13 de integración y 1 de tiempo real contra `flynext_test`.
- T043–T045: pago simulado, confirmación transaccional y consulta del boleto validados por el propietario junto con T038–T042. Pasaron la compilación, la migración del resumen del boleto y la prueba adicional de reintento por colisión. Los cambios de US2 se publicaron en APR-044.
- T046–T047: checkout y boleto validados por el propietario. Pasaron la compilación de Angular y la demo en dos sesiones de Chromium contra `flynext_test`. Se comprobó pago rechazado, confirmación única, acceso al boleto del dueño, ocupación en tiempo real, expiración, foco, impresión y disposición a 320 px.
- Checkpoint US2 e [informe de cierre](implement-lote-3-report.md) validados por el propietario. APR-041 cerrada como `VERIFIED`.

## Estado del lote 4 (APR-043)
- T048–T052 y T055–T057: backend validado por el propietario. La línea base de siete fallos y tres éxitos pasó a diez casos en verde contra `flynext_test`. E3 busca por día en Bogotá, E13 cancela sin tocar las reservas y E12 usa los mismos conteos del mapa.
- T053, T054 y T058: pantallas de búsqueda, administración y dashboard validadas por el propietario tras compilar y completar la demo en Chromium contra `flynext_test`. Se comprobaron la búsqueda en vivo, la cancelación con vista previa, la ocupación autenticada y la disposición a 320 px.
- Checkpoints de US3 y US4 e [informe de cierre del lote 4](implement-lote-4-report.md) validados por el propietario. APR-043 cerrada como `VERIFIED`. Los lotes 3 y 4 quedaron publicados en el commit `7641cc3` bajo APR-044.

## Estado del lote 5 (APR-045)
- T059–T060: README y prueba Playwright de dos contextos validados por el propietario. La prueba pasó contra `flynext_test`.
- T061–T062: revisiones de accesibilidad y seguridad validadas por el propietario. Evidencias en `docs/governance/audit-log.md`.
- T063: arranque reproducido desde un clon temporal. Evidencias validadas por el propietario.
- T064: CI opcional diferida por decisión del propietario según D-58.
- T065: hechos de Implement incorporados a `docs/ia.md`. Actualización validada por el propietario.

## Pendientes
- Bug de checkout reportado por el propietario: ninguna tarjeta de prueba permite finalizar la reserva en el entorno `flynext`. Causa encontrada (APR-050/051): el campo Vencimiento trunca `MM/AAAA` y no acepta `MMAA`. Corrección verificada (APR-053: navegador y Playwright 2/2) y publicada (APR-055); registrada en Jira como FLYN-15 (APR-054) y cerrada en Done (APR-056).
- Riesgo para Tasks: fijar Prisma 7.10.1 (la skill `prisma-orm-setup` usa Prisma 8 por defecto); ver `plan-report.md` §G.

## Acciones prohibidas en esta fase
- Codex: ejecutar tareas fuera del alcance de su APR aprobada o instalar dependencias de aplicación fuera del alcance de instalación aprobado. Para el lote 1, el alcance de instalación se limita a las dependencias de T005 y T006, con las versiones acordadas. Claude Code: escribir en el repositorio sin una APR emitida para él o generar código productivo. Ambos: escribir en Jira sin APR.

## Herramientas
- Spec Kit 1.4.7 · Claude Code 2.1.334 · codex-cli 0.173.0 (login OK) · git 2.53.0 · Node 22.23.5 (nvm) · Docker 29.10.1 / Compose 5.8.1 · Atlassian MCP conectado (escrituras en APR-012 y APR-014).
