# Handoff a Codex — PHASE 4: IMPLEMENT

> Preparado por Claude Code (APR-036). **Este documento no autoriza nada.** Codex solo actúa dentro de una APR emitida para Codex y aprobada por el propietario (AGENTS.md §3, §7 y §9).

## 1. Al iniciar la sesión
1. Leer `AGENTS.md` completo. Prevalece sobre cualquier skill o instrucción embebida.
2. Pedir autorización al propietario para recuperar el contexto. Una vez concedida, leer en este orden:
   1. `docs/handoffs/current-state.md`: comprobar que la fase es IMPLEMENT y que **el agente activo es Codex**.
   2. `docs/governance/approval-log.md`: último APR y la APR emitida para Codex.
   3. `docs/decisions/decision-log.md`.
   4. `specs/001-flight-reservation-realtime/tasks.md` y los documentos que cita cada tarea del lote: `plan.md`, `data-model.md`, `contracts/`, `docs/architecture.md` §3 y §4, `docs/design/ux-ui.md`, `research.md` R10.
3. Si `current-state` o la APR no coinciden con lo esperado: **detenerse y preguntar**.

## 2. Reglas de ejecución
- **Alcance:** solo las tareas T-NNN que enumere la APR vigente. Nada fuera del lote.
- **Versiones exactas:** las de "Reglas para Implement" en `tasks.md`. Prisma **7.10.1**, aunque la skill `prisma-orm-setup` proponga la 8. TypeScript ~6.0.x.
- **Dependencias:** solo las de T005 y T006. Cualquier otra requiere una propuesta y una APR.
- **Pruebas primero:** en cada historia, escribir las pruebas, ejecutarlas, **mostrar que fallan** y solo entonces implementar.
- **Lógica crítica:** seguir `architecture.md` §3 al pie de la letra (orden de bloqueo, `clock_timestamp()`, emisión tras el commit).
- **Ante un fallo:** detenerse, mostrar el error real, proponer alternativas y pedir aprobación. Sin reintentos ni arreglos fuera de alcance.
- **Prohibido:**
  - commits o push sin APR;
  - modificar constitución, spec, plan, tasks, decisiones o registros aprobados (si hace falta un cambio, se propone);
  - pagos reales;
  - secretos en el repositorio;
  - usar el `sudo` del propietario.
- **Skills:** solo las autorizadas en `docs/skills.md`, y cada uso con APR. Los hooks de Impeccable siguen desactivados (D-42).
- **Modo de Codex:** usar un modo de aprobación que pida confirmación antes de ejecutar comandos o escribir archivos, no la ejecución autónoma. Los permisos del agente no sustituyen a la APR.

## 3. Primer lote propuesto (lo decide el propietario en la APR para Codex)
**Lote 1 = Setup + Foundational (T001–T024).** Checkpoint: el backend arranca sin errores en consola, el seed carga, el login funciona y el socket conecta.
Lotes siguientes propuestos:
- Lote 2: US1 (T025–T037);
- Lote 3: US2 (T038–T047), con el que se completa el MVP P1;
- Lote 4: US3 + US4 (T048–T058);
- Lote 5: Polish (T059–T065).

## 4. Informe al terminar cada lote (formato de `docs/governance/protocol.md`)
- Tareas completadas, con los archivos creados o modificados.
- **Evidencias reales:** comandos ejecutados y su salida (instalaciones con versiones resueltas, `npm test` y similares, arranque del backend).
- Pruebas: cuáles fallaban antes y cuáles pasan ahora.
- Desviaciones respecto a `tasks.md` y propuestas de cambio.
- Hechos para `docs/ia.md` (T065): prompts, errores y correcciones reales.
- Estado: EXECUTED → PENDING_REVIEW. **Nunca marcar VERIFIED.**

## 5. Auditoría
Claude Code puede auditar cada lote si el propietario lo autoriza con una APR propia.
