# Estado actual del proyecto

- **Actualizado:** 2026-12-02 (APR-020)
- **Fase SDD activa:** PHASE 2 — PLAN (iniciada en APR-018). PHASE 1 — SPECIFY cerrada (VERIFIED).
- **Agente activo:** Claude Code
- **Último APR:** APR-020 (ver `docs/governance/approval-log.md`)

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
- PL-1 entorno (APR-019/020): Node v22.23.5 + npm 10.9.9 (nvm 0.41.0) en WSL; Docker 29.10.1 + Compose v5.8.1 en WSL.

## Siguiente actividad (no autorizada todavía)
- PL-2: verificación de skills candidatas (Impeccable y catálogo), sin instalar.
- Hoja de ruta de Plan aprobada como marco: PL-1..PL-9 (ver APR-018 en audit-log).

## Pendientes
- D-35 (datos semilla) y 2 PROPOSED_ASSUMPTION (zona horaria, moneda); ejecución de D-07 (`codex login`) antes de Implement.

## Acciones prohibidas en esta fase
- Iniciar Tasks o Implement; generar código productivo; instalar dependencias de aplicación; escribir en Jira sin APR; ejecutar actividades PL-x sin su APR.

## Herramientas
- Spec Kit 1.4.7 · Claude Code 2.1.334 · codex-cli 0.173.0 (sin login) · git 2.53.0 · Node 22.23.5 (nvm) · Docker 29.10.1 / Compose 5.8.1 · Atlassian MCP conectado (escrituras realizadas solo en APR-012).
