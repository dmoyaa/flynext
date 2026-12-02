# Mapeo Jira ↔ IDs internos

- Proyecto: `FLYN` "Flynext" (team-managed) · Workflow: To Do / In Progress / Done (D-37)
- Fase SDD mediante etiquetas `sdd-*`; prioridad mediante `prioridad-p1` / `prioridad-p2` (D-38)
- Creado en APR-012 (2026-12-02)

| ID interno | Tipo | Clave Jira | Parent | Etiquetas | URL |
|---|---|---|---|---|---|
| E1 | Epic | FLYN-1 | — | funcional, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-1 |
| E2 | Epic | FLYN-2 | — | tecnica, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-2 |
| HU-01 | Story | FLYN-3 | FLYN-1 | hu-01, prioridad-p2, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-3 |
| HU-02 | Story | FLYN-4 | FLYN-1 | hu-02, prioridad-p1, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-4 |
| HU-03 | Story | FLYN-5 | FLYN-1 | hu-03, prioridad-p1, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-5 |
| HU-04 | Story | FLYN-6 | FLYN-1 | hu-04, prioridad-p2, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-6 |
| TEC-01 | Task | FLYN-7 | FLYN-2 | tec, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-7 |
| TEC-02 | Task | FLYN-8 | FLYN-2 | tec, sdd-plan | https://davidmoya789.atlassian.net/browse/FLYN-8 |
| TEC-03 | Task | FLYN-9 | FLYN-2 | tec, sdd-implement | https://davidmoya789.atlassian.net/browse/FLYN-9 |
| TEC-04 | Task | FLYN-10 | FLYN-2 | tec, sdd-implement | https://davidmoya789.atlassian.net/browse/FLYN-10 |
| TEC-05 | Task | FLYN-11 | FLYN-2 | tec, prioridad-p1, sdd-validate | https://davidmoya789.atlassian.net/browse/FLYN-11 |
| TEC-06 | Task | FLYN-12 | FLYN-2 | tec, sdd-specify | https://davidmoya789.atlassian.net/browse/FLYN-12 |
| TEC-07 | Task | FLYN-13 | FLYN-2 | tec, sdd-implement | https://davidmoya789.atlassian.net/browse/FLYN-13 |
| TEC-08 | Task | FLYN-14 | FLYN-2 | tec, sdd-validate | https://davidmoya789.atlassian.net/browse/FLYN-14 |

## Enlaces

| Origen | Tipo | Destino |
|---|---|---|
| FLYN-4 (HU-02) | blocks | FLYN-5 (HU-03) |
| FLYN-4 (HU-02) | blocks | FLYN-6 (HU-04) |
| FLYN-11 (TEC-05) | relates to | FLYN-4 (HU-02) |
| FLYN-11 (TEC-05) | relates to | FLYN-5 (HU-03) |

## Historial de estados

| Fecha | Clave | Cambio | APR | Nota |
|---|---|---|---|---|
| 2026-12-02 | FLYN-8 (TEC-02) | To Do → Done (transición 31) | APR-029 | Comentario 10000 con enlace a `docs/architecture.md` y commits de Plan |

Las demás incidencias siguen en To Do.
