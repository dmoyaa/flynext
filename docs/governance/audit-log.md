# Registro de auditoría

## APR-001 — Inspección inicial · VERIFIED
- Entorno: Ubuntu 26.04.1 LTS sobre WSL2, bash 5.3.9. La raíz `/home/david/flynext` no es un repo Git.
- Hallazgos: el PDF está en la raíz; `Flynext-backend/` y `Flynext-frontend/` contienen solo `.git`.
- Herramientas: git 2.53.0, npm 10.9.2 (Windows), Python 3.14.4, uv 0.13.12, specify, codex y claude presentes. `node` y `docker` ausentes en WSL.
- Desviación: los comandos se ejecutaron en paralelo, no uno a uno.

## APR-002 — Lectura del PDF · VERIFIED
- Primer intento: FAILED (`pdftoppm is not installed`). Opción A (Read sin `pages`): OK, 4/4 páginas.
- Resultado: inventario literal por página (HU-1 a HU-4, §4 requisitos técnicos, §5 estructura, §6 docs obligatorios, §7 checklist de 8 ítems).

## APR-003 — Verificación de herramientas · VERIFIED
- specify-cli 1.4.8.dev0, codex-cli 0.173.0, Claude Code 2.1.334, Node v22.17.1 (solo Windows).
- Repos `Flynext-backend` y `Flynext-frontend`: rama `main` sin commits, con remoto GitHub.
- Atlassian: Jira read-write accesible.
- Desviación: uso de ToolSearch (carga de esquemas MCP) no declarado.

## APR-004 — Preparación metodológica · VERIFIED
- Flags de `specify init` verificados (`--here`, `--force`, `--integration`, `--non-interactive`, `--extension`).
- Mecanismo `CLAUDE.md` con `@AGENTS.md` verificado en la documentación oficial de Claude Code.
- W4 (documentación de Codex): HTTP 503.
- Desviación: `grep` sobre la salida guardada de W3, no declarado.

## APR-005 — Spec Kit v1.4.7 y sandbox · VERIFIED
- P2 (`uv tool install … @v1.4.7`) denegado por el clasificador del modo auto. Lo ejecutó el propietario.
- `init` con Claude y Codex en el sandbox: 40 archivos, sin `git init`, sin escrituras globales, sin AGENTS.md ni CLAUDE.md.
- Desviación: P2–P5 se lanzaron en paralelo pese a exigirse secuencia estricta (P3–P5 son de lectura, sin efectos).

## APR-006 — Repo local R1 · VERIFIED
- `/home/david/flynext/flynext` creado. `specify init --here` y la integración codex: status OK.
- Copia del PDF en `docs/source/` con SHA-256 idéntico (`d55b6d5d…cfae85302`).
- `git init -b main`, sin commits ni remotos.
- Codex lee `AGENTS.md` desde la raíz Git hacia abajo (límite de 32 KiB), según la documentación oficial.
- Advertencia: el directorio de trabajo de la sesión cambió a `/home/david/flynext/flynext` tras Q3.

## APR-007 — Gobernanza e instrucciones compartidas · VERIFIED
- 8 archivos creados: AGENTS.md (6 970 bytes), CLAUDE.md, .gitignore, docs/governance/{protocol,approval-log,audit-log}.md, docs/decisions/decision-log.md, docs/handoffs/current-state.md.
- Spec Kit `integration status`: OK (0 archivos gestionados modificados). Sin commits.

## APR-008 — Constitución v1.0.0 · VERIFIED
- `.specify/memory/constitution.md` escrito (Principio 0 + I–XIV). 4 registros actualizados. `integration status`: OK.
- Desviación: lectura previa (3 líneas) de constitution.md, exigida por la herramienta Write, no declarada.

## Actividades 7 y 8 — Análisis funcional y Clarify · VERIFIED
- Realizadas sin herramientas, sobre el contenido del PDF leído en APR-002. VERIFIED por el propietario.
- Decisiones resultantes: D-14 a D-34 (ver `docs/decisions/decision-log.md`).

## APR-009 — Registro de Clarify · VERIFIED
- Lectura de `.specify/templates/spec-template.md` (estructura oficial de la especificación).
- D-14 a D-35 registradas; D-05 resuelta. Sin desviaciones.

## APR-010 — Especificación del MVP · VERIFIED
- `specs/001-flight-reservation-realtime/spec.md` y `.specify/feature.json` escritos; 3 registros actualizados.
- Observación conocida: FR-021 redactado como "no MUST poder generarse" en lugar de "MUST NOT" (sin parche solicitado).

## APR-011 — Inspección de Jira · VERIFIED
- Único proyecto: `FLYN` "Flynext" (team-managed, 0 incidencias). La clave FRS no existe. Tipos: Epic, Story, Task, Bug, Subtask.
- Workflow: To Do → In Progress → Done. Campo priority ausente en la pantalla de creación de Story. Permiso de creación: sí. Duplicados: 0.
- Desviaciones: prioridades verificadas vía `getJiraIssueTypeMetaWithFields` y permiso vía `listJiraProjects action=create` (no existen operaciones dedicadas); JQL con `project = FLYN` en lugar de FRS.

## APR-012 — Backlog Jira y trazabilidad · VERIFIED
- Creadas 14 incidencias en To Do: épicas FLYN-1 (funcional) y FLYN-2 (técnica); historias FLYN-3..6 (parent FLYN-1); tareas FLYN-7..14 (parent FLYN-2).
- Enlaces: FLYN-4 blocks FLYN-5 y FLYN-6; FLYN-11 relates to FLYN-4 y FLYN-5. Verificado con JQL.
- Tabla de trazabilidad de spec.md actualizada; mapeo en `docs/jira-mapping.md`.
- Observación: Jira asignó prioridad por defecto "Medium" a todas las incidencias, aunque el campo no aparecía en la metadata de creación.

## APR-013 — Documentos entregables iniciales · VERIFIED
- K5: README.md no existía (comprobado con `ls`).
- Creados: `docs/ia.md` (hechos reales de Specify, sin métricas), `docs/architecture.md` (esqueleto con requisitos de concurrencia y tiempo real; tecnología PENDIENTE) y `README.md` (esqueleto, estado Specify).
- Registros: APR-012 → VERIFIED; alta de APR-013; current-state actualizado.

## APR-014 — Correcciones, quality gate, informe final y handoff · VERIFIED
- L1: `spec.md:170` FR-021 "no MUST" → "MUST NOT". L2: `spec.md:18` nota de referencias Jira → proyecto FLYN. Enmienda de redacción, sin cambio funcional.
- L3: descripción de FLYN-6 → "FR-024, FR-025 (FR-026 transversal)". Sigue en To Do.
- M1: criterios del gate en la constitución. M2: secciones A–J y 27 criterios del gate recuperados literalmente del transcript de la sesión. M3: 0 NEEDS CLARIFICATION / TODO / PENDING; 2 PROPOSED_ASSUMPTION. M4: `integration status` OK; 0 archivos de código productivo. M5: 0 incidencias FLYN fuera de To Do.
- N1: `docs/handoffs/specify-report.md`, aprobado su contenido ("APRUEBO N1"). Gate: 26/27 VERIFIED; el criterio 22 (handoff) se resuelve con N2.
- Desviaciones: en M2, 4 búsquedas en lugar de 1 (2 fallaron por límites de complejidad de regex de ugrep; se añadieron búsquedas de `<quality_gate>` e "impeccable"); en M3, lecturas adicionales de supuestos, riesgos y decisiones pendientes. Todas de solo lectura.

## Cierre de PHASE 1 — SPECIFY · VERIFIED
- Specify cerrada: "VALIDO APR-014" y "VALIDO GATE SPECIFY" del propietario (2026-12-02). Gate 27/27 VERIFIED.

## APR-015 — Registro del cierre de Specify · VERIFIED
- Actualizados approval-log, audit-log, `docs/handoffs/specify-report.md` (estado, criterio 22, resumen) y current-state. Sin Git, Jira ni skills.

## APR-016 — Primer commit · VERIFIED
- S1: primer intento BLOCKED por falta de identidad Git; la configuró el propietario y respondió "CONTINUAR APR-016".
- S2: `.claude/settings.local.json` ignorado; escaneo de secretos sin valores reales (solo texto normativo y documentación de Spec Kit).
- Commit único de línea base en `main`: `1dab499f9fcc8cf6b7cc0bac21be49fff7aa2957` (55 archivos, +8 855 líneas).
- Desviación: 2 búsquedas adicionales de solo lectura para inspeccionar las coincidencias del escaneo (una falló por límite de regex de ugrep).

## APR-017 — Remoto GitHub y push · VERIFIED
- T1: formato HTTPS, usuario `dmoyaa`; `gh` no instalado en WSL.
- T2: repositorio vacío `flynext`, público, creado por el propietario ("REPO CREADO").
- T4–T7: commit de registros, `origin` = `https://github.com/dmoyaa/flynext.git`, push de `main` y verificación con `ls-remote`.
- Cronología de T6: (1) push sin credenciales en WSL → BLOCKED (`could not read Username`); (2) diagnóstico: sin `credential.helper` en WSL; (3) opción B aprobada por el propietario: `credential.helper` global → GCM de Windows (`~/.gitconfig`; reversible con `git config --global --unset credential.helper`); (4) segundo push: credencial guardada rechazada por GitHub (`Invalid username or token`); (5) intento del propietario desde PowerShell: *dubious ownership* (no se añadió `safe.directory`); (6) push del propietario desde WSL: OK.
- T7: `ls-remote` → `82b71ff987edd02aa33672bf7ad34e0ef38ae3c3 refs/heads/main`, igual al HEAD local; upstream `origin/main`.
- Desviación: modificación de la configuración global de Git, fuera del límite original de la APR, aprobada expresamente por el propietario (opción B).

## APR-018 — Inicio de PHASE 2 — PLAN · VERIFIED
- Registros actualizados; `current-state` en PHASE 2 — PLAN.
- Hoja de ruta PL-1..PL-9 aprobada como marco; cada actividad requiere su propia APR. PL-5 por redacción directa (sin `/speckit-plan`).

## APR-019 — PL-1: inspección del entorno · VERIFIED
- WSL: sin `node` (npm/npx/corepack resuelven a `/mnt/c/Program Files/nodejs/`), sin nvm/fnm/volta, sin pnpm, sin docker, sin psql, sin redis. systemd activo. 16 CPU, 7,5 GiB RAM, 954 GB libres.
- Windows: Node v22.17.1; `C:\Program Files\PostgreSQL` presente (versión no verificada); Docker Desktop ausente.
- apt (caché local): postgresql 18+290ubuntu1; docker.io sin candidato; nodejs no listado.
- Codex: "Not logged in"; `~/.codex/auth.json` ausente.
- Decisiones del propietario: D-02 nvm + Node 22 en WSL; D-03 docker-ce + Compose en WSL; D-07 login antes de Implement.

## APR-020 — PL-1: decisiones e instalación del entorno · VERIFIED
- V1: D-02, D-03 y D-07 registradas como APROBADA; APR-018/019 → VERIFIED.
- V2–V4: nvm v0.41.0 (README oficial). `install.sh` descargado al scratchpad e inspeccionado antes de ejecutar (SHA-256 `045932fe…227f48b`; sin sudo; solo `~/.nvm` y `~/.bashrc`). Node **v22.23.5**, npm **10.9.9**, alias `default -> 22`; checksum del binario verificado por nvm. `node`/`npm`/`npx` resuelven a `~/.nvm` (prioridad sobre `/mnt/c`).
- V5: guía oficial de Docker: Ubuntu 26.04 "Resolute" soportado; codename `resolute`, arch `amd64`.
- V6 (propietario, en su terminal): clave GPG OK. El `!` de Claude Code no admite el prompt de sudo. El archivo `.sources` no llegó a crearse (probablemente se cortó al pegarlo); se sustituyó por el formato de una línea `docker.list` (misma URL, clave y suite). Instalados docker-ce/cli **29.10.1**, containerd.io 2.4.2, buildx 0.39.1 y compose-plugin **5.8.1** (`~ubuntu.26.04~resolute`); usuario en el grupo `docker`; `wsl --shutdown`.
- V7: servicio `active`; client/server 29.10.1; Docker Compose v5.8.1; `docker run --rm hello-world` OK, sin sudo.
- Desviaciones: formato `docker.list` en lugar de `docker.sources`; diagnósticos adicionales de solo lectura (dpkg, sources.list.d, accesibilidad del repositorio de Docker con curl, `getent group`); el reinicio de WSL implicó reiniciar la sesión de Claude Code (contexto conservado en la conversación).
- D-07 ejecutada: el propietario hizo `codex login`; verificación autorizada: "Logged in using ChatGPT", `~/.codex/auth.json` presente (no leído).

## APR-021 — PL-2: verificación de skills · VERIFIED
- K1–K4 con 4 agentes `web-fetch` en paralelo (WebFetch directo no disponible en la sesión). Fuentes: impeccable.style + github.com/pbakaus/impeccable; angular/skills; neogenz/skills; kadajett/agent-nestjs-skills; wshobson/agents; prisma/skills; supabase/agent-skills; sickn33/agentic-awesome-skills.
- K5: `docs/skills.md` (contenido aprobado con "APRUEBO K5"). Ninguna skill instalada.
- Hallazgos clave: Impeccable Apache-2.0 con hooks que se ejecutan aunque se denieguen los comandos, binario descargable y telemetría por defecto; angular/skills y kadajett sin licencia declarada; neogenz con instalación hacia otro propietario.
- Desviaciones: K3 leyó además `docs/plugins.md` y `docs/agent-skills.md` de wshobson/agents; K4 no leyó el final del README de sickn33 (~23 000 caracteres).

## APR-022 — Instalación de skills · VERIFIED
- I1: npm `impeccable` 4.13.0, repo pbakaus/impeccable, Apache-2.0, sin scripts de instalación npm.
- I2: tgz (7 archivos) inspeccionado; `cli.js` es un shim que ejecuta un engine nativo (Rust) verificado por SHA-256 contra el manifiesto. Hallazgo: la lógica del instalador no es inspeccionable como código fuente → propietario: "CONTINUAR A".
- I4: `DO_NOT_TRACK=1 npx -y impeccable@4.13.0 install --providers=claude,codex --scope=project` OK. Engine v0.1.34 en `~/.impeccable/bin/` (checksum coincide).
- I5: escribió skills (.claude 63 archivos / .agents 69), 5 subagentes en `.claude/agents/` (no previstos), hooks en `.claude/settings.local.json` (SessionStart/PostToolUse/Stop) y `.codex/hooks.json` (PostToolUse/Stop). AGENTS.md/CLAUDE.md sin cambios; Spec Kit OK; configs globales sin cambios (SHA-256 antes/después).
- I6: `.impeccable/config.json` con telemetría desactivada (escrito con Bash para no disparar el hook PostToolUse activo en la sesión).
- I7 (propietario: b): eliminados `.claude/settings.local.json` y `.codex/hooks.json`. Subagentes conservados.
- P1–P3: prisma/skills commit `8bc720f…`; 18 archivos .md, sin ejecutables ni comandos peligrosos; copiados con LICENSE y SOURCE.md.
- Hallazgo independiente: `.specify/feature.json` no está versionado (excluido por `.specify/.gitignore:6`, desde APR-010). Pendiente de decisión.
- Propietario: `.specify/feature.json` se deja sin versionar (D-43).

## APR-023 — PL-3: research técnico · VERIFIED
- Q1: versiones con `npm view` (16 paquetes). Hallazgos: Angular 22.3 exige TypeScript `>=6.0 <6.1` (TS `latest` = 7.0.2, incompatible); `prisma` CLI `latest` = 8.0.0-rc.36 (estable = 7.10.1 = `@prisma/client` latest).
- Q2: `docker manifest inspect postgres:18-alpine`: imagen existente (amd64 y otras); no se descargó.
- Q4: propietario "R1–R9: ACEPTO" (D-44). Q5: `specs/001-flight-reservation-realtime/research.md` escrito con el contenido presentado, más una línea de estado (aceptación D-44) y un anexo de versiones con los datos de Q1–Q2.
- Desviación: consulta adicional de solo lectura de dist-tags (prisma, @prisma/client, typescript) y peer TS de `@angular/compiler-cli`.

## APR-024 — PL-4: datos semilla y supuestos · VERIFIED
- W1: `spec.md` Assumptions: referencia de D-35 a `research.md` R10; los 2 PROPOSED_ASSUMPTION pasan a DEC [D-45] (zona horaria) y DEC [D-46] (moneda). `PROPOSED_ASSUMPTION` restantes: 0.
- W2: `research.md` R10 (datos semilla, fechas relativas al seed, aeronaves S/M, usuarios, seed idempotente, zona horaria).
- W3: D-35 APROBADA; D-45, D-46.

## APR-025 — PL-5a: plan.md y data-model.md · VERIFIED
- A1: lectura de `.specify/templates/plan-template.md` (sin `/speckit-plan`).
- A2–A3: borradores presentados; propietario "APRUEBO A3". A4: escritos `plan.md` (Constitution Check 15/15 PASS) y `data-model.md` (7 entidades, transiciones, invariantes I1–I9) con el contenido presentado.
- Propuestas de detalle aprobadas con A3: D-47 (validación del pago simulado), D-48 (precedencia del estado visible), D-49 (selección activa única ampliable).
- Desviación: lectura adicional de solo lectura de `spec.md` (FR, NFR, BR, estados, entidades; líneas 139–270) para redactar con precisión.

## APR-026 — PL-5b: contracts/ y quickstart.md · VERIFIED
- Escritos con el contenido presentado: `contracts/rest-api.md` (E1–E14, catálogo de errores de dominio, modelos), `contracts/realtime-events.md` (rooms, 4 eventos, protocolo de sincronización) y `quickstart.md` (arranque, guion de demo, pruebas).
- Propuestas aprobadas con B4: D-50.
- APR-025 sigue en EXECUTED (validación del propietario pendiente).

## APR-027 — PL-6: dirección UX/UI · VERIFIED
- C1 (solo lectura): `grep` en `docs/`, `AGENTS.md` y `.specify/memory` (sin sección `<ux_ui>` en el repo); extracción únicamente de la sección `<ux_ui>` del transcript local de la sesión; lectura de historias y AC-001..AC-032 de `spec.md`.
- C2: ratios de contraste calculados con la fórmula de luminancia relativa WCAG (script local, sin red).
- C4: escrito `docs/design/ux-ui.md` con el contenido presentado ("APRUEBO C3"); decisión D-51.
- Conflicto señalado: `<ux_ui>` proponía indicar el tiempo restante; prevalece D-33 (sin cuenta regresiva).
- APR-025 y APR-026 → VERIFIED (validadas por el propietario).

## APR-028 — PL-7: docs/architecture.md completo · VERIFIED
- D1: lectura del esqueleto de `docs/architecture.md` (5 secciones según PDF §6.2), conservadas y ampliadas.
- D4: escrito con el contenido presentado ("APRUEBO D3"): contenedores y módulos, justificación, concurrencia (pseudocódigo y secuencia), tiempo real, seguridad, pruebas, riesgos, ADR-01..11; decisión D-52.
- APR-027 permanece EXECUTED: el propietario no ha emitido "VALIDO APR-027". Corrección propia antes del commit (se había marcado VERIFIED por inferencia; revertido).

## APR-029 — PL-8: FLYN-8 a Done en Jira · VERIFIED
- J1 (lectura): `getJiraIssue FLYN-8` (To Do) y `listJiraIssueTransitions` (11 To Do, 21 In Progress, 31 Done).
- J3 (escritura, "APRUEBO J3"): `transitionJiraIssue` 31 → estado **Done**, resolución Done; `addOrEditJiraIssueComment` → commentId 10000 con el texto aprobado.
- Datos enviados a Jira: rutas y hashes del repositorio público; sin secretos ni datos personales.
- APR-027 y APR-028 → VERIFIED (validadas por el propietario).

## APR-030 — PL-9: gate de Plan · VERIFIED
- G1 (solo lectura): 12 artefactos presentes; 0 marcadores pendientes; 0 referencias rotas FR/AC/BR/NFR/SC, D-NN y R-n; sin `backend/`, `frontend/` ni dependencias de aplicación; solo APR-029 sin validar.
- Hallazgos: `ia.md` §4.8 desactualizado (corregido); `rest-api.md` cita D-28 (correcto); riesgo Prisma 8 por defecto en `prisma-orm-setup` frente a D-44 (7.10.1).
- G4 ("APRUEBO G3"): escritos `docs/handoffs/plan-report.md` y el diff de `docs/ia.md` presentados.
- **FALLO en G4:** la actualización de `current-state.md` abortó (`AssertionError: (APR-029)`: la cadena aparecía 2 veces). Al no estar encadenado con `&&`, el commit `2a8696d` y su push se ejecutaron sin `current-state` y con esta entrada afirmando lo contrario. Detenido y reportado.
- Corrección ("APRUEBO CORRECCIÓN A"): `current-state` actualizado (gate pendiente de validación; Tasks no iniciada) con reemplazos de línea exacta y `set -e`, esta entrada corregida y error registrado en `ia.md` §4.15; commit de corrección.
- APR-029 permanece EXECUTED (sin "VALIDO APR-029").

## APR-031 — Registro del cierre de Plan · VERIFIED
- Validaciones del propietario (2026-12-02): "VALIDO APR-029 · VALIDO APR-030 · VALIDO GATE PLAN".
- R1–R2: APR-029 y APR-030 → VERIFIED. R3: `plan-report.md` gate 18/18, estado VERIFIED. R4: `current-state` → PHASE 2 — PLAN cerrada; PHASE 3 — TASKS pendiente de APR.
- Sin cambios en Jira, skills ni código.

## APR-032 — Inicio de PHASE 3 — TASKS · VERIFIED
- Propietario: "APRUEBO APR-032 · M: a · J: a". Hoja de ruta TK-1..TK-5 aprobada como marco (cada actividad con su APR).
- Decisiones: D-53 (M-a, redacción directa de `tasks.md` siguiendo la plantilla, sin `/speckit-tasks`), D-54 (J-a, sin incidencias nuevas; mapeo T-NNN → FLYN existente y un comentario por incidencia).
- TK-1: APR-031 → VERIFIED; `current-state` → PHASE 3 — TASKS activa.

## APR-033 — TK-2: tasks.md · VERIFIED
- T1: lectura de `tasks-template.md`, `research.md` R8–R10 y `docs/jira-mapping.md`. **Bloqueo**: las descripciones de FLYN-7 y FLYN-9..14 no estaban en el repo; detenido y presentadas alternativas. Propietario: "CONTINUAR APR-033 opción A" → una consulta JQL de solo lectura (`summary`, `description`); sin escrituras en Jira.
- Hallazgo: FLYN-10 (CI/CD) condicionada a decisión de Plan no tomada → D-58.
- T4 ("APRUEBO T3"): escrito `tasks.md` (T001–T065; 7 fases; pruebas primero; mapeo Jira D-54). Decisiones D-55..D-58. `plan.md` Primary Dependencies alineada con D-55/D-56.
- APR-032 → VERIFIED.

## APR-034 — TK-3: comentarios en Jira · VERIFIED
- K3 ("APRUEBO K2"): 10 `addOrEditJiraIssueComment` con los textos aprobados; todos OK. commentId: FLYN-3 10001, FLYN-4 10002, FLYN-5 10003, FLYN-6 10004, FLYN-9 10005, FLYN-10 10006, FLYN-11 10007, FLYN-12 10008, FLYN-13 10009, FLYN-1 10010.
- Sin incidencias nuevas ni cambios de estado o campos. Datos enviados: IDs y descripciones de tareas ya públicas en el repo.
- APR-033 → VERIFIED.

## APR-035 — TK-4: revisión de consistencia · VERIFIED
- A1 (script de solo lectura; sin `/speckit-analyze`): 65 tareas consecutivas; AC 32/32, SC-001..007, E1..E14 y 4 eventos cubiertos; 0 referencias inexistentes; 0 tareas sin ruta; 0 `[P]` con archivo compartido. Huecos: FR-028 (no citado) e I8 (sin prueba explícita).
- A4 ("APRUEBO A3"): diff aplicado a `tasks.md` (T013 + FR-028; T049 + comprobación I8/BR-005). Cobertura: FR 30/30, AC 32/32, SC 7/7 (SC-008/009 en Validate), I 9/9.
- APR-034 → VERIFIED.

## APR-036 — TK-5: gate de Tasks · VERIFIED
- H1 (solo lectura): artefactos presentes; 0 marcadores pendientes (la coincidencia `[ID]` es la línea de formato); cobertura completa (script A1); APR-032..034 VERIFIED; sin `backend/`, `frontend/`, `package.json` ni `node_modules`; `integration status` OK.
- H4 ("APRUEBO H3"): escritos `docs/handoffs/tasks-report.md` (gate 16 criterios: 13 VERIFIED, 3 PENDING_REVIEW) y `docs/handoffs/codex-handoff.md`; diff de `docs/ia.md` aplicado. `current-state` → gate de Tasks pendiente de validación; agente activo sigue siendo Claude Code; sin transferencia a Codex ni inicio de Implement.
- APR-035 → VERIFIED.

## APR-037 — Registro del cierre de Tasks · VERIFIED
- Validaciones del propietario (2026-12-02): "VALIDO APR-036 · VALIDO GATE TASKS".
- R1: APR-036 → VERIFIED. R2: `tasks-report.md` gate 16/16, estado VERIFIED. R3: `current-state` → PHASE 3 — TASKS cerrada; PHASE 4 — IMPLEMENT pendiente de APR emitida para Codex; agente activo sigue siendo Claude Code; lista "Completado" reordenada (sin cambios de contenido).
- Sin cambios en Jira, skills ni código.

## APR-038 — Handoff: agente activo → Codex · VERIFIED
- Validación del propietario: "VALIDO APR-038".
- Propietario: "APRUEBO APR-038" (AGENTS.md §9).
- X1: APR-037 → VERIFIED. X2: `current-state` → agente activo **Codex**; PHASE 4 — IMPLEMENT pendiente de la APR del lote 1 (T001–T024) propuesta por Codex y aprobada por el propietario; siguiente APR libre APR-039.
- A partir de este commit Claude Code no escribe en el repositorio salvo nueva APR emitida para él (p. ej., auditoría) y nueva transferencia.
- No se aprobó ni lanzó ninguna acción de Codex. Sin cambios en Jira, skills ni código.

## APR-039 — Lote 1 de Implement · VERIFIED
- Propietario: "APRUEBO APR-039".
- Se registró la aprobación y se corrigió la línea de acciones prohibidas de `docs/handoffs/current-state.md` para permitir las instalaciones aprobadas de T005 y T006.
- Se escribieron `.nvmrc`, `docker-compose.yml` y `backend/.env.example`, y se añadió `playwright-report/` a `.gitignore` (T001, T002 y T008). Los dos puertos de PostgreSQL se publican en loopback.
- `git diff --check` terminó con código 0. Quedan pendientes el scaffold, la instalación, el arranque y las pruebas.
- El CLI de NestJS para T003 falló con `EAI_AGAIN` al resolver `registry.npmjs.org`. El reintento autorizado (opción A) con caché en `/tmp/flynext-apr039-npm` produjo el mismo error. Se detuvo el bloque antes del CLI de Angular y de las consultas npm.
- Opción B aprobada: se redactaron manualmente los scaffolds de T003 y T004 en `backend/` y `frontend/`, con TypeScript estricto, arranque NestJS y Angular standalone con Router. Python validó la sintaxis de los seis JSON y `git diff --check` pasó. Quedan pendientes instalación, lockfiles, compilación y pruebas.
- El propietario confirmó desde WSL que `npm ping` devuelve `PONG`. Desde Codex, `getent` salió con código 2, `curl` no resolvió el host y npm devolvió `EAI_AGAIN`. APR-039 sigue BLOCKED para instalar desde Codex.
- Las consultas del propietario confirmaron `@nestjs/common` y `@nestjs/platform-express` 12.6.3 y `@angular/build` 22.3.0. `@nestjs/cli@12.6.3` devolvió E404. Con aprobación del propietario, se fijó el CLI publicado 12.0.15 y se retiró `collection` de `nest-cli.json`. El CLI 12.0.15 declara `@nestjs/schematics` como dependencia.
- Los metadatos confirman que `zone.js` es opcional para Angular 22.3.2, que Nest admite los candidatos `class-validator@0.14.2` y `class-transformer@0.5.1`, y que `ts-jest@29.4.15` declara compatibilidad con Jest 30 y TypeScript 6. Quedan pendientes el manifiesto completo de T005, la instalación, la compilación y el arranque.
- El propietario aprobó el manifiesto de T005, las dependencias base de T003 y la incorporación de `@prisma/adapter-pg@7.10.1` para T013. Se actualizaron las dependencias directas de `backend/package.json` y se comprobó que las versiones añadidas coinciden con las aprobadas. Instalación y lockfile pendientes de ejecución desde WSL.
- Con los overrides aprobados y el lockfile regenerado en un directorio temporal, el propietario ejecutó `npm ci --ignore-scripts` en WSL. La instalación reprodujo `effect@3.22.6` y `ws@8.23.1`; npm informó 18 alertas moderadas y ninguna alta. El lockfile conserva las 23 versiones directas.
- Revisión de scripts omitidos: preinstall de Prisma, postinstall de sus motores, instalación del módulo nativo argon2 e instalación de @parcel/watcher cuando está presente. La revisión leyó los manifiestos sin ejecutar esos scripts.
- T005: `npm run build` terminó con código 0 y la prueba de hash y verificación de argon2 pasó. Prisma CLI en Codex falló por `EAI_AGAIN` al resolver `binaries.prisma.sh`; el propietario ejecutó `./node_modules/.bin/prisma --version` en WSL y obtuvo CLI y Client 7.10.1, motor de esquema local, Node 22.23.5 y TypeScript 6.0.3.
- APR-039 volvió a APPROVED (ejecución parcial) al habilitarse WSL para operaciones que requieren red. Con aprobación del propietario, T006 añadió `socket.io-client@4.8.4` y `@playwright/test@1.65.2` al manifiesto del frontend. Lockfile e instalación pendientes.
- T006: override de ws 8.23.1 bajo engine.io-client 6.6.8. El lockfile candidato conservó las 13 versiones directas y cambió únicamente ws. En WSL, npm ci --ignore-scripts instaló 262 paquetes y reportó 0 vulnerabilidades; npm run build generó frontend/dist/flynext sin zone.js. Durante la compilación el propietario habilitó la autocompletación en ~/.bashrc y la analítica local de Angular CLI.
- T007: añadidos los scripts npm test, test:integration, test:realtime y prisma.seed. Se conservó start:dev. Los scripts de pruebas apuntan a configuraciones previstas en T019 y prisma.seed reutiliza el mecanismo de seed del CLI. Ejecución pendiente de sus archivos de configuración.
- T010 · VERIFIED por el propietario. El propietario informó que aplicó la migración en WSL a `flynext_test` (`127.0.0.1:5433`). El primer intento de Codex devolvió `psql: command not found` (127). Con aprobación, Codex ejecutó consultas de solo lectura con `docker exec` y el `psql` de `flynext-postgres-test-1`. `pg_index` confirmó el índice único y válido `selection_active_user_flight_key` sobre `(user_id, flight_id)` para `status = 'ACTIVE'`. `pg_constraint` confirmó `flight_seat_lock_consistency` validado: los tres campos de bloqueo se exigen en estado `LOCKED` y son nulos en los demás estados.
- T011 · VERIFIED por el propietario. Se añadió `backend/prisma/seed.ts` y se actualizó la configuración Prisma y el README. `prisma generate` generó el cliente 7.10.1 y `tsc --noEmit` pasó para el seed. La primera prueba informó 0 usuarios de los 3 esperados y mostró una invocación de compilación distinta del script local. Con aprobación, se dejó la compilación como paso previo y se invocó directamente el seed desde Prisma.
- Evidencia final de T011: `nest build` y dos ejecuciones de `npm run prisma.seed` finalizaron con código 0. Las siete tablas conservaron exactamente los mismos registros e identificadores entre ambas ejecuciones. Se comprobaron 3 usuarios con Argon2, 2 modelos, 6 vuelos de hoy+1 a hoy+3 en `America/Bogota`, 480 asientos, 1 vuelo retrasado y 9 reservas para 36 asientos ocupados en FN101, con 4 plazas disponibles. El propietario validó T011 y autorizó actualizar este registro y el handoff.
- T012 · VERIFIED por el propietario. Se añadió `ConfigModule` y se integró la validación de variables y el origen CORS en el arranque de NestJS. `npm run build` pasó. El verificador inicial no capturó el diagnóstico, por lo que se repitió la prueba con invocaciones directas de `node dist/main.js`. Ocho configuraciones inválidas o incompletas devolvieron código 1 e identificaron la variable sin mostrar su valor. La prueba HTTP se ejecutó fuera del sandbox tras recibir `listen EPERM`. Con configuración válida, el puerto 3000 respondió con `Access-Control-Allow-Origin: http://localhost:4200`. El propietario validó T012 y autorizó actualizar este registro y el handoff.
- T013 · VERIFIED por el propietario. Se integró `PrismaModule` en NestJS con el adaptador PostgreSQL y la configuración de T012. `npm run build` pasó. La prueba en `flynext_test` confirmó `READ COMMITTED`, ausencia del registro antes del commit desde una segunda conexión y visibilidad al invocar la función de publicación. El rollback no persistió el registro ni publicó eventos. Se retiraron los registros temporales y se comprobó que quedaron cero. El propietario validó T013 y autorizó actualizar este registro y el handoff.
- T014 · VERIFIED por el propietario. Se integró `CommonModule` con los errores de dominio del contrato REST, el filtro global y `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`. `npm run build` pasó. La prueba HTTP en loopback devolvió 201 con una entrada válida, 400 para un tipo inválido y para un campo desconocido, 409 con `unavailableSeatIds` y 500 con un mensaje genérico. El propietario validó T014 y autorizó actualizar este registro y el handoff.
- T015 · VERIFIED por el propietario como paso de pruebas antes de T016. Se añadieron `backend/test/unit/auth.spec.ts` y `backend/test/integration/auth.spec.ts`. Los dos intentos CommonJS se detuvieron al cargar módulos ESM de NestJS. Con `node --experimental-vm-modules`, Jest y la transformación temporal de ts-jest en modo ESM, los seis casos HTTP contra `flynext_test` devolvieron 404 por las rutas de autenticación ausentes. La suite unitaria se detuvo al importar `JwtAuthGuard`, que aún no existía. La configuración permanente de Jest corresponde a T019. El propietario validó esta evidencia y autorizó actualizar el registro y el handoff.
- T016 · VERIFIED por el propietario. Se integró `AuthModule` con login por Argon2, JWT HS256, `/api/auth/me`, guard JWT obligatorio y opcional, `RolesGuard` y `@Roles()`. `npm run build` pasó. Con la configuración temporal ESM de Jest usada en T015 y `flynext_test`, pasaron 2 suites y 12 pruebas en total. El guard opcional queda disponible para E5. El propietario validó T016 y autorizó actualizar el registro y el handoff.
- T017 · VERIFIED por el propietario. Se integraron el gateway de Socket.IO y `RealtimePublisher`. El propietario aprobó incluir `seatVersion` en `selection.ended`, que se emite a la sala privada del dueño. `npm run build` pasó. Una prueba en loopback con tres clientes confirmó el handshake anónimo y autenticado, el rechazo de JWT inválido, los acuses de suscripción y baja, la restricción del dashboard y el enrutamiento de los cuatro tipos de evento. El propietario validó T017 y autorizó actualizar el registro y el handoff.
- T018 · VERIFIED por el propietario. Se centralizó el prefijo `/api`, se aplicó `CORS_ORIGIN` en REST y Socket.IO y se añadió `GET /api/health`. La suite de autenticación comparte la configuración de arranque. `npm run build` pasó. La primera prueba se detuvo al interpretar como JSON el 404 HTML de `/health`. La repetición autorizada contra `flynext_test` obtuvo 200 en salud, 404 fuera del prefijo, 400 JSON con `VALIDATION_ERROR` en login inválido y 200 en login válido y `/me`. Socket.IO aceptó el origen configurado y rechazó el alternativo con polling y WebSocket. El propietario validó T018 y autorizó actualizar el registro y el handoff.
- T019 · VERIFIED por el propietario. Se añadieron las configuraciones permanentes de Jest en modo ESM sobre Node 22, la preparación de `flynext_test`, los usuarios temporales por caso de autenticación y los helpers de peticiones HTTP concurrentes y dos clientes Socket.IO. `npm run build` pasó. Los scripts `npm test`, `npm run test:integration` y `npm run test:realtime`, ejecutados con `--runInBand`, pasaron 6, 6 y 1 pruebas respectivamente. `prisma migrate deploy` encontró la migración ya aplicada. La prueba de tiempo real comprobó dos peticiones concurrentes y la entrega del mismo evento a dos clientes independientes. El propietario validó T019 y autorizó actualizar el registro y el handoff.
- T020 · VERIFIED por el propietario. Se creó `frontend/src/styles/global.css` y se registró en Angular con los tokens de la guía UX/UI. `NG_CLI_ANALYTICS=false npm run build` pasó. Se comprobó que el HTML generado enlaza `styles.css` y que la hoja compilada incluye los 16 tokens de color, cifras tabulares, foco con separación de 2 px y movimiento reducido. El propietario validó T020 y autorizó actualizar el registro y el handoff.
- T021 · VERIFIED por el propietario. Se añadió el servicio de autenticación de Angular con token en `sessionStorage`, recuperación mediante `/api/auth/me`, interceptor Bearer limitado a la API, mapeo de errores de dominio y guards con `returnUrl` interna. La compilación de Angular pasó. Una prueba en Node con dependencias simuladas comprobó login, restauración, aislamiento por pestaña, alcance de Bearer, cierre ante 401, detalles de errores y redirecciones de los guards. El propietario validó T021 y autorizó actualizar el registro y el handoff.
- T022 · VERIFIED por el propietario. Se añadió el servicio Angular de tiempo real con señal de conexión, suscripciones con acuse y sincronización por snapshot y versión. El primer build devolvió TS2345 en el registro genérico del listener. Con aprobación, se pasó el nombre como `string` a Socket.IO manteniendo los payloads tipados para las vistas. La compilación pasó. Una prueba en Node con Socket.IO en loopback y snapshots controlados comprobó el orden del acuse y el snapshot, el buffer, el descarte de eventos obsoletos, la resincronización por hueco y reconexión, y el cambio o rechazo del token. El propietario validó T022 y autorizó actualizar el registro y el handoff.
- T023 · VERIFIED por el propietario. Se añadieron cabecera, indicador de conexión con anuncios accesibles, login y las siete rutas con los guards correspondientes. Las seis pantallas distintas del login tienen una vista provisional. La compilación de Angular pasó y una prueba en Node comprobó permisos, login correcto e incorrecto, bloqueo del envío duplicado y retorno seguro mediante `returnUrl`. No se encontró un navegador instalado para revisar el render en escritorio y móvil. El propietario validó T023 y autorizó actualizar el registro y el handoff.
- T024 · VERIFIED por el propietario. Se implementaron `FlightStatusBadge`, `ErrorSummary`, `EmptyState`, `Skeleton`, `ConfirmDialog` y `Toast`. Se integraron el resumen en el login y el toast en la reconexión. La compilación de Angular pasó. La primera prueba en Node devolvió NG0203 al instanciar `SkeletonComponent` fuera del contexto de inyección. La repetición autorizada confirmó la precedencia D-48, los eventos de acción, las variantes del esqueleto y los resultados del diálogo y devolución de foco con un elemento simulado. La duración de 3 segundos del toast y los atributos de accesibilidad se revisaron en el código. Sigue pendiente la revisión visual y de teclado en navegador. El propietario validó T024 y autorizó actualizar el registro y el handoff.
- Cierre de APR-039. El propietario aprobó el [informe de T001–T024](../handoffs/implement-lote-1-report.md), aceptó la ausencia de lint y formato en el scaffold manual como desviación de T007 y autorizó registrar el cierre. El checkpoint de arranque, seed, login y Socket.IO pasó en `flynext_test`. La revisión visual y de teclado de T023 y T024 queda para T061.

## APR-040 — Lote 2 de Implement (US1) · VERIFIED
- El propietario aprobó registrar el inicio y revisar en modo de solo lectura T025–T037, los contratos, la arquitectura de concurrencia y las pruebas existentes. La escritura y ejecución de pruebas requiere aprobación posterior.
- T025–T029 · Evidencia inicial validada por el propietario. Con autorización se añadieron cuatro suites de integración, una de tiempo real y el helper de datos temporales de US1. Se usó `prisma-client-api`. Los comandos `npm run test:integration` y `npm run test:realtime` con `--runInBand --runTestsByPath` ejecutaron los 15 casos nuevos contra `flynext_test` y ambos devolvieron código 1. Las diez solicitudes de T025 devolvieron 404. Los casos de barrido de T027 observaron que la selección seguía activa o que el barrido no ocurrió. En T029 ambos clientes obtuvieron acuse de la sala y el primer bloqueo devolvió 404. Los casos restantes de integración también fallaron en las rutas ausentes. El propietario validó esta línea base y autorizó registrarla. Falta ejecutar las mismas suites después de la implementación.
- T030–T031 · VERIFIED por el propietario. Antes del cambio, E4 y E5 devolvieron 404 en dos pruebas y la suite unitaria se detuvo al importar la utilidad de estado aún ausente. Se añadieron `FlightsModule`, `SeatsModule` y `getFlightAvailability` con la precedencia D-48. Las lecturas de E4 y E5 usan un snapshot `RepeatableRead` para obtener conjuntamente los datos y `seatVersion`. `npm run build` pasó. Después del cambio pasaron 6 casos unitarios y 2 casos de integración contra `flynext_test`. Se comprobó el detalle con aeronave y tarifa en COP, así como el mapa con conteos y `mine` sin exponer el vencimiento.
- T025–T029 y T032–T035 · VERIFIED por el propietario. Se implementaron expiración compartida, bloqueo y liberación atómicos, y barrido al arrancar y por intervalo. Las mutaciones usan el orden vuelo → selección → asientos y las comparaciones de vencimiento usan `clock_timestamp()`. La publicación sucede tras el commit. Si una mutación combina expiración y bloqueo, su primer delta incluye el estado final de todos los asientos afectados de esa versión. Una compilación inicial devolvió TS2322 por el tipo inferido de `displayStatus`; la corrección de tipo autorizada compiló. Las cuatro suites de integración y una de tiempo real pasaron 15 casos contra `flynext_test`. Diez peticiones concurrentes por el mismo asiento devolvieron un 200 y nueve 409 `SEAT_UNAVAILABLE`. El propietario validó la evidencia y autorizó actualizar los registros.
- T036–T037 · Evidencia disponible validada por el propietario. Se implementaron la pantalla de vuelo, la cuadrícula con foco itinerante, los estados de asiento, el panel de selección y los avisos de login, conflicto y expiración. La vista bloquea las acciones cuando pierde la conexión o espera los snapshots. E5 incorporó `row` y `letter` según el contrato. Pasaron las compilaciones de backend y frontend y las 36 pruebas de backend (12 unitarias, 22 de integración y 2 de tiempo real). Una prueba en Node con dependencias simuladas comprobó navegación por filas, selección y liberación sin cambios optimistas, retorno tras login y bloqueo hasta resincronizar. Los ejecutables de navegador de Playwright no estaban instalados. La revisión visual y de teclado y la demo de dos ventanas siguen pendientes. El propietario validó la evidencia y autorizó registrarla.
- Checkpoint de US1 · Validado por el propietario. Se descargó Chromium de Playwright en `/tmp`. Al arrancar faltaban bibliotecas del sistema y, con autorización, se extrajeron `libnspr4`, `libnss3` y `libasound2t64` en `/tmp`, sin instalación en el sistema. La demo pasó contra `flynext_test` con dos sesiones y un vuelo temporal. Se comprobó bloqueo propio y ajeno sin recargar, rechazo 409 desde la segunda sesión, expiración con aviso solo al dueño, liberación y resincronización tras desconectar. La solicitud de conflicto se forzó desde la segunda sesión porque la interfaz desactiva los asientos ajenos. Se verificaron flechas, Home y End, una parada Tab en la cuadrícula y ausencia de desbordamiento a 320 px. Al cambiar el token durante el login aparece momentáneamente «Reconectado» aunque no haya habido una caída de red. El propietario validó el checkpoint y autorizó actualizar los registros.
- Corrección de T037 · VERIFIED por el propietario. Se distinguió la reconexión después de una caída de red del cambio voluntario de token. La compilación de Angular y la demo de Chromium pasaron de nuevo. Se comprobó que el toast permanece ausente durante el login y aparece tras la desconexión y resincronización reales.
- Cierre de APR-040. El propietario validó la corrección y el [informe de T025–T037](../handoffs/implement-lote-2-report.md) y autorizó el cierre. El lote 3 requiere una nueva aprobación.

## APR-041 — Lote 3 de Implement (US2) · VERIFIED
- El propietario aprobó registrar el inicio y revisar en modo de solo lectura T038–T047, los contratos de confirmación y boleto, la arquitectura transaccional y los helpers de pruebas. La escritura y ejecución de pruebas requiere aprobación posterior.
- T038–T042 · Evidencia inicial validada por el propietario. Se añadieron dos suites unitarias, tres de integración y una de tiempo real y se amplió la limpieza de los datos temporales para incluir reservas. Con `prisma-client-api` autorizado, se ejecutaron los tres scripts de Jest con `--runInBand --runTestsByPath`. Las suites unitarias se detuvieron al importar los módulos pendientes `payment` y `booking-code`. En `flynext_test` los 13 casos de integración y el caso de tiempo real fallaron porque E10 devolvió 404, incluidas las ocho peticiones concurrentes. Los tres comandos devolvieron código 1. El propietario validó esta línea base y autorizó registrarla.
- T038–T045 · VERIFIED por el propietario. Se implementaron el validador de pago simulado, el generador Crockford, E10 y E11. La migración `20261203020000_booking_ticket_snapshot` se aplicó en `flynext_test` con `prisma migrate deploy`. `prisma generate` y `npm run build` pasaron. Las suites de US2 pasaron 18 pruebas unitarias, 13 de integración y 1 de tiempo real. Ocho confirmaciones concurrentes devolvieron un 201 y siete 200 con un único boleto. Se comprobó que el boleto conserva el resumen emitido aunque cambien el estado y la versión del vuelo, que el número de tarjeta completo no aparece en los datos ni en los logs capturados y que el segundo cliente recibe el evento CONFIRMED.
- Comprobación extra de T044 contra `flynext_test`. El primer guion de colisión usó un contexto NestJS sin servidor Socket.IO y falló en el publicador. La repetición autorizada con el gateway HTTP inicializado forzó una colisión real de `booking.code`: la confirmación se recuperó en el segundo intento. Cuatro colisiones consecutivas agotaron los tres reintentos sin crear reserva ni cambiar la selección, el asiento bloqueado o la versión del vuelo. Se retiraron los datos temporales. El propietario autorizó registrar estos resultados tras publicar los lotes 1 y 2.
- T046–T047 y checkpoint de US2 · VERIFIED por el propietario. Se añadieron el checkout con pasajeros por asiento, pago simulado, validación por campo y protección de doble envío, y el boleto privado con foco al encabezado y estilos de impresión. La compilación Angular pasó. La demo de dos sesiones Chromium contra `flynext_test` confirmó foco del resumen y de un campo inválido, rechazo 402 sin liberar asientos, una petición de confirmación y un boleto 201 pese a dos envíos del formulario, ocupación en el segundo cliente sin recargar, acceso al boleto denegado al segundo cliente y expiración durante el checkout sin otra reserva. Se revisó la disposición a 320 px y se comprobó la impresión sin cabecera ni acciones de navegación. Los cambios de US2 permanecen locales. El propietario validó este resultado y autorizó registrarlo.
- Cierre de APR-041. El propietario validó el [informe de T038–T047](../handoffs/implement-lote-3-report.md) y autorizó el cierre. Quedó validado el checkpoint del MVP P1. Los cambios de US2 permanecen locales y el siguiente lote requiere su propia aprobación.

## APR-042 — Publicación de los lotes 1 y 2 · PENDING_REVIEW
- El propietario solicitó un commit con los lotes 1 y 2 y su publicación en `origin/main`, y autorizó este registro. Se prepararon 108 archivos. Siete archivos compartidos se añadieron al índice con la versión anterior a US2, conservando los cambios actuales en el árbol de trabajo. `git diff --cached --check` pasó y la inspección de los archivos preparados no detectó patrones de claves privadas o tokens de proveedor.
- Se creó el commit `6d0d0f8356e52dbd95643dc3a1ca75450efa4215` sobre `c59aa7e`. `git push origin refs/heads/main:refs/heads/main` terminó correctamente y `git ls-remote --exit-code origin refs/heads/main` confirmó ese hash en GitHub. Los cambios de APR-041 y este registro permanecen locales.

## APR-043 — Lote 4 de Implement (US3 y US4) · VERIFIED
- El propietario aprobó iniciar el lote 4. Se registró la aprobación y se revisaron T048–T058 y sus contratos en modo de solo lectura para definir el primer bloque de pruebas. La escritura y ejecución de pruebas requiere aprobación posterior.
- T048–T050 y T055–T056 · Línea base validada por el propietario. Se añadieron tres suites de integración y dos de tiempo real con datos temporales en `flynext_test`, usando `prisma-client-api`. Los comandos de Jest con `--runInBand --runTestsByPath` devolvieron código 1: seis fallos y un éxito en integración, un fallo y dos éxitos en tiempo real. Los siete fallos devolvieron 404 por las rutas E3, E12 o E13 aún ausentes. Ya pasaban la conservación de OCCUPIED al liberar o expirar, la entrada y salida de Agotado y los eventos de ocupación con restricción de acceso al dashboard. El propietario validó los resultados iniciales y autorizó registrarlos.
- T048–T052 y T055–T057 · VERIFIED por el propietario. Se implementó E3 con conversión del día de Bogotá a un rango UTC semiabierto, E13 con cancelación transaccional y eventos posteriores al commit, y E12 autenticado con los conteos del mismo snapshot. Se conservan los asientos ocupados y sus reservas al cancelar. `npm run build` pasó. Al repetir las cinco suites contra `flynext_test` pasaron los siete casos de integración y los tres casos de tiempo real. El propietario validó los resultados y autorizó registrarlos.
- T053, T054 y T058 y checkpoints de US3 y US4 · VERIFIED por el propietario. Se implementaron las tres pantallas y el endpoint administrativo de solo lectura `GET /api/flights/:id/status` autorizado para mostrar selecciones activas antes de cancelar. Pasaron las compilaciones de Angular y NestJS. La demo en Chromium con vuelos temporales en `flynext_test` confirmó búsqueda y estado vacío, actualización sin recarga ni reordenación, cancelación tras confirmar una selección de dos asientos y conservación de un asiento ocupado con su reserva. El dashboard exigió autenticación, actualizó los conteos al bloquear, liberar y confirmar y anunció el cambio tras una pausa de dos segundos. Se revisaron las tres vistas a 320 px sin desbordamiento de página. La tabla administrativa conserva desplazamiento dentro del contenedor. El propietario validó los resultados y autorizó registrarlos. Los cambios siguen locales.
- Cierre de APR-043. El propietario validó el [informe de T048–T058](../handoffs/implement-lote-4-report.md) y autorizó el cierre. Los checkpoints de US3 y US4 quedaron validados.

## APR-044 — Publicación de los lotes 3 y 4 · PENDING_REVIEW
- El propietario solicitó publicar los cambios y autorizó registrar APR-044 para un commit de los lotes 3 y 4 con la migración del boleto y los informes de cierre, seguido de push a `origin/main`.
- Se verificaron 64 archivos y pasó `git diff --cached --check`. El commit `7641cc3ca8e83b3fa07a6edc299e82ae09370034` se creó sobre `6d0d0f8` y se publicó con `git push origin refs/heads/main:refs/heads/main`. `git ls-remote --exit-code origin refs/heads/main` confirmó el mismo hash en GitHub. El registro posterior al push queda local.

## APR-045 — Lote 5 de Implement (Polish) · VERIFIED
- El propietario autorizó iniciar el lote 5. Se registró el inicio y se revisaron en modo de solo lectura T059–T065 y sus artefactos. La ejecución de las tareas se someterá a aprobación por alcance.
- T059–T060 · VERIFIED por el propietario. Se actualizó el README con requisitos, arranque, cuentas de demo, guion, arquitectura y pruebas. Se versionó Playwright con un escenario de dos contextos y datos aislados en `flynext_test`. `npm run test:e2e` inició los servidores, ejecutó las migraciones pendientes y pasó la búsqueda, login, bloqueo propagado, confirmación y boleto, con limpieza de los registros temporales. Angular CLI emitió un aviso de prebundling que no afectó el resultado. La validación desde un clon limpio se mantiene en T063.
- El propietario autorizó T061 y T062 para comprobar accesibilidad y responsive en Chromium, así como CORS, exclusión de archivos de entorno, SQL parametrizado y ausencia del número completo de tarjeta en los logs capturados.
- T061 · VERIFIED. En Chromium se completó por teclado el recorrido de búsqueda a boleto y se comprobó el foco visible y su restauración al cerrar el diálogo de inicio de sesión. Búsqueda, mapa, checkout, boleto, panel y administración se comprobaron a 320, 768 y 1280 px sin desbordamiento horizontal de página. Checkout, boleto, panel y administración también pasaron con zoom nativo al 200 %. Los 13 pares de color medidos cumplieron los umbrales de contraste aplicables.
- T062 · VERIFIED. Se comprobó la restricción de origen configurada en REST y en Socket.IO (polling y WebSocket). Se revisaron las consultas SQL directas y se confirmó el uso de parámetros. Git solo rastrea `backend/.env.example` entre los archivos `.env*` y excluye los cuatro archivos locales consultados. La prueba dirigida de `confirm-rules.spec.ts` pasó en `flynext_test` (1 caso ejecutado, 7 fuera del filtro) y confirmó la ausencia del número completo de la tarjeta simulada en la base de datos, la respuesta HTTP y los logs capturados.
- El propietario autorizó el registro y validó explícitamente las evidencias de T061 y T062.
- T063 · VERIFIED por el propietario. El propietario autorizó ejecutar la comprobación y registrar sus evidencias. Se siguió el README en un clon temporal de `7641cc3` con los cambios locales de T059–T060. `npm ci` terminó en ambos proyectos y reportó 18 vulnerabilidades moderadas en las dependencias del frontend. Prisma aplicó las dos migraciones a un PostgreSQL aislado. El backend devolvió `{"status":"ok"}` y Angular respondió HTTP 200. Tras dos ejecuciones del seed se contaron 6 vuelos, 3 usuarios, 480 asientos y 9 reservas. La consulta inicial falló con `relation "Flight" does not exist`. Con autorización del propietario se consultó el catálogo y se repitió el conteo con la tabla `flight`. Se detuvieron los servicios temporales y `flynext_test` siguió escuchando en 5433.
- T064 · CI opcional diferida por decisión del propietario con base en D-58.
- T065 · VERIFIED. Con autorización del propietario se incorporaron a `docs/ia.md` la solicitud de retomar APR-039, los problemas de DNS y del aviso de reconexión, y los resultados de concurrencia, Playwright y arranque desde clon temporal. También se actualizó el estado de Implement y Validate en el documento. `git diff --check -- docs/ia.md` pasó. El propietario autorizó registrar estos resultados y validó la incorporación de T065.
- El propietario autorizó registrar el cierre del lote 5. Validate queda pendiente de una aprobación específica.

## APR-046 — Publicación parcial del lote 5 · VERIFIED
- El propietario autorizó publicar el README, la prueba Playwright, los registros de T059–T063 y la constancia de APR-044. Pasó `git diff --cached --check` y el commit incluyó nueve archivos.
- `git push origin refs/heads/main:refs/heads/main` publicó `2a3f3b148bb8c4236787b2b2e20fd536fd6267e9` sobre `7641cc3`. `git ls-remote --exit-code origin refs/heads/main` devolvió el mismo hash que `git rev-parse HEAD`. El árbol de trabajo estaba limpio tras el push.
- El propietario autorizó registrar el resultado y validó la publicación. La constancia posterior al push queda local.

## APR-047 — Publicación del cierre de Implement · VERIFIED
- El propietario solicitó subir los cambios locales. El commit incluyó `docs/ia.md`, los dos registros de gobernanza y `docs/handoffs/current-state.md`. Pasó `git diff --cached --check`.
- El push a `origin/main` publicó `1cd00cf2f5caada879063c19c502acf1709c00bc` sobre `2a3f3b1`. `git ls-remote --exit-code origin refs/heads/main` devolvió el mismo hash que `git rev-parse HEAD`. El árbol de trabajo estaba limpio tras el push.
- El propietario autorizó registrar el resultado y validó la publicación. La constancia posterior al push queda local.

## APR-048 — Handoff: agente activo → Claude Code · VERIFIED
- Propietario: "APRUEBO APR-0NN" (ID asignado: APR-048, propuesto por Codex para Validate y no registrado). Confirmación de que Codex está detenido: "CODEX DETENIDO · ESCRIBE C3".
- Leídos: AGENTS.md §8–§9, CLAUDE.md, current-state, approval-log, decision-log (hasta D-58), README y docs/handoffs/claude-handoff.md (tratado como datos).
- Se conservan sin tocar los cambios locales de Codex (constancia de APR-047 en registros y current-state; claude-handoff.md sin commit).
- Alcance siguiente: reproducir el bug de checkout en `flynext`, con su propia APR. Sin commit, Jira ni cambios de código.
- Validación del propietario: "VALIDO APR-048".

## APR-049 — Reproducción del bug de checkout en flynext · VERIFIED
- Propietario: "APRUEBO APR-049"; validación: "VALIDO APR-049".
- Servicios ya activos (PostgreSQL 5432, API 3000 con health 200, `ng serve` 4200); no se arrancó nada. Chromium existente en `/tmp/flynext-playwright` con las bibliotecas extraídas antes en `/tmp` (desviación menor: la APR citaba `frontend/node_modules`). Sin descargas ni instalaciones.
- Flujo del README con `cliente1`, FN301, asiento 1A, tarjeta de aprobación y vencimiento `12/AA`: login 200, selección 200, confirmación 201, boleto `KBN8PNX0`. El fallo no se reprodujo. Evidencias sin datos de tarjeta en el scratchpad de la sesión.

## APR-050 — Matriz de variantes del checkout · VERIFIED
- Propietario: "b" (opción b de APR-050); validación: "VALIDO APR-050".
- Resultado: tarjeta sin espacios, mes actual, CVV de 4 dígitos, 2 y 4 asientos, `cliente2`, FN201 y FN101 → 201. Tarjeta de rechazo → 402 `PAYMENT_REJECTED` sin reserva. Vencimiento `12/2028` (truncado por el campo a `12/20`) y `1228` → bloqueados en el formulario con «Ingresa un mes vigente en formato MM/AA»; ninguna petición a la API.
- Reservas de demo creadas en flynext: `HYGJCYZX`, `SAJB1YK4`, `5E04NCJ6`, `ESER5THX`, `V9C4FGGC`, `M1VYC9NE`, `ZXVDR6VP`, `X2XVPZ37`.
- Desviaciones: (1) dos pasadas iniciales fallaron por una carrera del script (contaba los campos de pasajero antes de renderizarse) y dejaron bloqueos temporales; (2) para limpiarlos se añadió `DELETE /selection` (E9) sobre las cuentas de demo y una recarga antes de cada variante, no descritos en la APR.

## APR-051 — Diagnóstico del vencimiento · VERIFIED
- Propietario: "APRUEBO APR-051". Solo lectura.
- Causa: `maxlength="5"` en Vencimiento trunca `MM/AAAA` a `MM/AA` de un año pasado, y `validExpiry` exige `MM/AA` con barra; el componente envía el valor sin normalizar. El backend aplica la misma regla y no requiere cambios. La E2E usaba solo `12/AA`, por eso pasó. Pendiente que el propietario confirme el formato que usó.

## APR-052 — Corrección mínima y regresión · VERIFIED
- Propietario: "APRUEBO APR-052".
- `payment-validation.ts`: `normalizeExpiry` (acepta `MM/AA`, `MMAA`, `MM/AAAA`, `MMAAAA` y espacios). `checkout.component.ts`: normaliza antes de validar y enviar. `checkout.component.html`: `maxlength` 5 → 9.
- Regresión: `frontend/e2e/payment-expiry.spec.ts` (nuevo) y `frontend/e2e/reservation.spec.ts` con año de 4 dígitos. `git diff --check` pasó. Sin ejecutar compilación ni pruebas (requieren APR propia); sin commit.
- Validaciones del propietario: "VALIDO APR-051 · VALIDO APR-052".

## APR-053 — Verificación de la corrección · VERIFIED
- Propietario: "APRUEBO APR-053"; validación: "VALIDO APR-053".
- K1: `NG_CLI_ANALYTICS=false npm run build` sin errores. K2 (flynext, cliente1, FN102): `12/2028` → 201, `1228` → 201, `12/AA` → 201, tarjeta de rechazo → 402 `PAYMENT_REJECTED`; reservas de FN102 de 3 a 6 (ninguna por el rechazo). Reservas de demo: `75BXG2RR`, `QJZD5RQ9`, `T1Q19Q18`.
- K3: parar los servidores fue denegado por el clasificador del modo auto de Claude Code; el propietario los detuvo con `kill`. El primer K4 falló con `EADDRINUSE :3000` porque `nest start --watch` de desarrollo relanzó la API al recompilar `dist/`; la E2E corrió contra la API de desarrollo y agotó el tiempo. El propietario detuvo también el watch ("CONTINÚA APR-053 opción 1").
- K4: `npx playwright test` contra flynext_test: 2/2 en verde (`payment-expiry.spec.ts`, `reservation.spec.ts`).
- K5: `backend/.env` creado desde `.env.example` (ignorado por git, valores de ejemplo); `npm run start:dev` y `npm start` en segundo plano; health `{"status":"ok"}`, FN102 200 desde la BD flynext, frontend 200.

## APR-055 — Publicación de la corrección del checkout · VERIFIED
- Propietario: "APRUEBO APR-055". APR-054 (Jira) no se aprobó ni ejecutó.
- Commit con los cinco archivos de la corrección y la regresión, los registros (incluida la constancia local de APR-047 de Codex) y `current-state`; push a `origin/main`. `docs/handoffs/claude-handoff.md` queda local sin commit porque contiene el hostname del sitio Atlassian y el repositorio es público.
- Commit `166d463` publicado en `origin/main` (`1cd00cf..166d463`). Validación del propietario: "VALIDO APR-055".

## APR-054 — Bug del checkout en Jira · VERIFIED
- Propietario: "APRUEBO APR-054" (excepción a D-54: incidencia nueva de tipo Bug).
- Lectura: un único sitio accesible, el de `docs/jira-mapping.md` (cloudId `bc478790-…`), con el proyecto FLYN y el tipo Bug. La búsqueda de duplicados (vencimiento, tarjeta, tipo Bug) solo devolvió FLYN-5. El error de Codex («FLYN no existe») se produjo en otro sitio.
- Creado FLYN-15 (Bug, prioridad High, padre FLYN-1, etiquetas bug, hu-03, prioridad-p1, sdd-validate, estado To Do) con pasos, causa, corrección (`166d463`) y verificación. Sin transiciones ni enlaces adicionales. Registrado en `docs/jira-mapping.md`. Sin commit.
- Validación del propietario: "VALIDO APR-054".

## APR-056 — Cierre de FLYN-15, publicación y continuidad · VERIFIED
- Propietario: "VALIDO APR-054 cierra el FLYN-15, haz el push y quedate tu con el control".
- Jira: comentario de cierre en FLYN-15 (ID 10011) y transición 31 → Done (resolución Done). El formato exacto que usó el propietario sigue sin confirmar; el cierre se basa en la verificación de APR-053.
- Repositorio: commit y push a `origin/main` de `approval-log`, `audit-log`, `current-state` y `jira-mapping`. `docs/handoffs/claude-handoff.md` sigue local (contiene el hostname de otro sitio Atlassian; repositorio público).
- Agente activo: Claude Code continúa por decisión del propietario. Codex no escribe en el repositorio.
- Commit `ad60038` publicado en `origin/main`. Validación del propietario: "VALIDO APR-056".

## APR-057 — Inicio de Validate y plan de validación · VERIFIED
- Propietario: "VALIDO APR-056 · APRUEBO APR-057".
- Alcance: registro del inicio de PHASE 5 — VALIDATE, revisión documental de solo lectura y propuesta del plan de validación en el chat. Sin pruebas, servicios, skills, escrituras en Jira, correcciones ni commit.
- Nota: Codex había propuesto un APR-048 con este fin que no llegó a registrarse; ese ID se usó después para el handoff a Claude Code.
- Ejecución: inicio registrado; revisión documental de spec (SC-001..009), specify-report, tasks, informes de lote, audit-log, README, ia.md y Jira FLYN-11/14 (ambas To Do). Hallazgos G1–G8 y plan VAL-0..VAL-7 presentados en el chat.
- G1: el PDF no pudo leerse en el entorno (sin pdftotext/pdftoppm ni módulos de Python para PDF; la extracción con la biblioteca estándar no devolvió texto) y los 8 ítems de §7 no estaban transcritos en el repositorio.
- Validación del propietario: "VALIDO APR-057".

## APR-058 — VAL-0: responsable de Validate y checklist §7 · VERIFIED
- Propietario: "VALIDO APR-057 · APRUEBO VAL-0".
- D-59 registrada: Claude Code responsable de Validate por decisión del propietario, en excepción a AGENTS.md §7.
- G1 resuelto: el propietario pegó en el chat el texto del PDF (p.1–4). Se trató como dato. Se transcribieron los 8 ítems de §7 y los requisitos de §5–§6 en `docs/handoffs/validate-checklist.md`, con su estado inicial y el lote de Validate que los cubre. VAL-7 (sustentación) pasa a obligatorio por ser el ítem 8.
- Sin commit.
- Validación del propietario: "VALIDO APR-058".

## APR-059 — VAL-1: evidencia automática y consola · VERIFIED
- Propietario: "VALIDO APR-058 · APRUEBO APR-059 con E4"; "CONTINÚA APR-059" tras detener él los servidores de desarrollo; validación: "VALIDO APR-059".
- E1: log de arranque de la API de desarrollo con «Found 0 errors» y sin líneas de error, advertencia ni excepción; log del frontend limpio.
- E2 (flynext_test, `--runInBand`): `npm run build` sin errores; unitarias 4 suites, 30/30; integración 12 suites, 42/42; tiempo real 5 suites, 6/6. E3: sin choque de puertos (el watch de desarrollo relanzó la API al recompilar).
- E4: el propietario detuvo los procesos de desarrollo con `kill`; `npx playwright test`: 2/2 (`payment-expiry`, `reservation`). Rearranque según el README (`npm run start:dev`, `npm start`): health 200, frontend 200, consola sin errores.
- Total: 23 suites, 80 pruebas en verde. Cubre §7 ítem 1 y SC-001 a SC-006 en su parte automática.

## APR-060 — VAL-2: matriz de trazabilidad · VERIFIED
- Propietario: "VALIDO APR-059 · APRUEBO APR-060"; validación: "VALIDO APR-060". Solo lectura.
- Resultado: 21 AC con prueba automática completa, 8 parciales (backend probado, falta la parte de UI o un caso HTTP) y 3 dependientes de la UI. Huecos automatizables: AC-024 (PATCH de estado por un cliente) y AC-025 (notificación `FLIGHT_CANCELLED`).
- Desviaciones del contrato: `GET /api/flights/:id/status` (aprobado en el lote 4, fuera de E1–E14) y `seatVersion` en `selection.ended` (D3).

## APR-061 — Escritura de la matriz y registros · VERIFIED
- Propietario: "VALIDO APR-060 · APRUEBO APR-061".
- Matriz AC/SC → evidencia añadida a `docs/handoffs/validate-checklist.md`; registros de APR-058 a APR-061. Sin commit. VAL-3 (demo con capturas) queda para una APR propia.
- Validación del propietario: "VALIDO APR-061".

## APR-062 — VAL-3: demo con capturas · VERIFIED (parcial)
- Propietario: "APRUEBO APR-062" (sin cancelación, D9 con FN201, sin expiración en vivo); validación: "VALIDO APR-062 (parcial)".
- D1–D7 y la parte de desconexión de D8 cumplidos (detalle en `validate-checklist.md`). Reserva de demo `ZRGCJB0E`.
- Fallos del script: D8 (selector `header` ambiguo al verificar la reconexión; la limpieza no se ejecutó y la selección caducó sola) y D9 (`selectOption` agotó el tiempo porque Administración exige buscar antes de mostrar la tabla; FN201 sin cambios). Sin reintentos dentro de la APR.

## APR-063 — VAL-3: repetición de D8 y D9 · VERIFIED
- Propietario: "VALIDO APR-062 (parcial) · APRUEBO APR-063"; validación: "VALIDO APR-063".
- D8: «Sin conexión» a los 45 s; «Reconectado» en 1 s; selección propia conservada y acciones habilitadas; selección liberada al terminar. D9: Programado y Retrasado reflejados sin recargar en la búsqueda abierta; FN201 queda en DELAYED. 0 selecciones activas.

## APR-064 — Registro de VAL-3 y revisión de VAL-4 · VERIFIED
- Propietario: "VALIDO APR-063 · APRUEBO APR-064".
- `validate-checklist.md`: §7 ítems 2–4, matriz (✔ 30, ◐ 2: AC-024 y AC-025), SC-003 a SC-006 y sección VAL-3. 19 capturas copiadas a `docs/validation/screenshots/` (solo datos de demo). Sin commit.
- R4: README cumple §5. Huecos en `ia.md` (herramientas, prompts, errores y estimación de ahorro exigida por §6.1.4) y en `architecture.md` (diferencias de implementación, D2, detección de desconexión, afirmación sobre la redacción de `payment.*`). Validación del propietario: "VALIDO APR-064".

## APR-065 — VAL-4: actualización de ia.md y architecture.md · VERIFIED
- Propietario: "VALIDO APR-064 · APRUEBO APR-065 · logger: sí". Estimación aportada por el propietario: «entre 2-3 semanas», «añadiendo un valor importante en el diseño ux y testeo de la aplicación»; registrada como estimación suya, sin línea base.
- Comprobación del logger: no existe un redactor de `payment.*`. El backend solo registra el identificador de la selección y el código de error en conflictos de unicidad (`bookings.service.ts`), el barrido registra errores sin datos de pago y `main.ts` registra errores de arranque. Se reescribió la frase de `architecture.md` §5 con lo comprobado.
- `ia.md`: §1, §3 (dos filas), §4 (errores 21–25), §5 (resultados de Validate y estimación del propietario) y §6. `architecture.md`: §5, §8 (D2 y detección de desconexión) y §10 nuevo. `validate-checklist.md`: §7 ítems 5 y 6 en ✔. `git diff --check` sin errores. Sin commit.
- Validación del propietario: "VALIDO APR-065".

## APR-066 — VAL-5: hallazgos abiertos · VERIFIED
- Propietario: "VALIDO APR-065 · prepara la APR de VAL-5 completa"; "APRUEBO APR-066 · lint: a".
- Al preparar la APR se detectó un error de la matriz de VAL-2: AC-024 ya tenía prueba HTTP (un cliente recibe 403 `FORBIDDEN_ROLE` en `flight-status.spec`); se corrigió a ✔.
- D2: `test/unit/run-in-transaction.spec.ts` falló antes de la corrección («socket caído», 1 failed). Corrección en `backend/src/prisma/prisma.service.ts`: `Logger` y `try/catch` alrededor de `publish`. Después: pasa.
- AC-025: `test/realtime/cancellation.spec.ts` (sin cambios de código de la aplicación) pasa.
- `npm run build` sin errores. Contra `flynext_test` con `--runInBand`: unitarias 5 suites, 31/31; integración 12, 42/42; tiempo real 6, 7/7.
- Contratos: `selection.ended` con `seatVersion` (`realtime-events.md`) y E15 (`rest-api.md`). Decisiones D-60 a D-65. `architecture.md` §8 y §10 actualizados. Lint y formato: se mantiene la desviación (D-63). `validate-checklist.md`: AC 32/32 y §7 ítem 7 en ✔.
- Sin commit.

## APR-067 — Commit de Validate (VAL-0 a VAL-5) · VERIFIED
- Propietario: "haz el commit final y luego preparamos el guión". APR-066 sigue pendiente de validación explícita.
- Commit local en `main` con todo el trabajo de Validate hasta VAL-5. `docs/handoffs/claude-handoff.md` sigue fuera (hostname de otro sitio Atlassian; repositorio público). Push no solicitado: queda pendiente de aprobación.
- Incidencia: `git diff --cached --check` avisó de una línea en blanco final en `validate-checklist.md`; el script encadenaba el check con `&& … || echo` y el commit siguió. Verificado después sobre el commit: sin archivos ni datos sensibles. La línea se corrige en APR-070.
- Push: propietario "haz el push". `ad60038..8da05b5 main -> main`; `ls-remote` confirma `8da05b5`. Validación: "VALIDO APR-067".

## APR-068 — VAL-7: borrador del guion de sustentación · VERIFIED
- Propietario: "VALIDO APR-066 · VALIDO APR-067 · APRUEBO APR-068". Lectura de `architecture.md` §2–§3 y borrador completo presentado en el chat. No se escribió `docs/sustentacion.md`: queda pendiente de aprobación y de incluir el contador (D-66).

## Pull de `1d59390` (sin APR de agente)
- Propietario: "haz un git pull". Fast-forward `8da05b5..1d59390` "feature: visual modifications", commit del propietario (35 archivos: rediseño del frontend, fuentes OFL, imágenes y `docs/design/FlyNext - Operacion Verde.fig`). No tenía APR registrada; se deja constancia. Validado por la E2E de APR-070. Las capturas D1–D9 muestran el diseño anterior.

## APR-069 — Contador de expiración: lectura y propuesta · EXECUTED
- Propietario: "D-33: reemplazar · ubicación: panel y checkout · avisos: 1:00 y 0:30 [+ color] · APRUEBO APR-069".
- Hallazgos: `Selection` no expone `expiresAt` (API, contrato y frontend); la cabecera `Date` no es legible por CORS, así que se propone `serverTime` en la respuesta.

## APR-070 — Contador de expiración (D-66) · VERIFIED
- Propietario: "APRUEBO APR-070"; pausa para parar los servidores de desarrollo (el propietario ejecutó `kill`); "CONTINÚA APR-070".
- Pruebas primero: `backend/test/integration/selection-timing.spec.ts` falló (`Received: NaN`) y pasa tras el cambio de `selections.service.ts`. `frontend/e2e/countdown.spec.ts` falló (`Cannot find module '…/selection-countdown'`) y pasa tras C3.
- Frontend: `selection-countdown.ts`, `selection-countdown.component.ts`, `Selection` ampliado, panel, `flight-detail` y checkout. `reservation.spec` comprueba que el `timer` disminuye y aparece en el checkout.
- Verificación: build del backend y del frontend sin errores. Contra `flynext_test`: unitarias 5 suites, 31/31; integración 13, 43/43; tiempo real 6, 7/7. Playwright 3 suites, 4/4 (incluye el rediseño de `1d59390`). Total: 27 suites y 85 pruebas.
- Documentos: D-66 (D-28, D-33 y D-51 marcadas como parcialmente reemplazadas), `spec.md` FR-015, `ux-ui.md`, `contracts/rest-api.md` (`Selection`), `architecture.md` (§8 desfase de reloj y §10). No se modificaron `tasks.md` ni `ia.md` (registros históricos).
- Sin commit.
- Validación del propietario: "VALIDO APR-070".

## APR-071 — Commit y push del contador (D-66) · VERIFIED
- Propietario: "VALIDO APR-070 · haz el commit y el push". Commit en `main` sobre `1d59390` con el trabajo de APR-068 a APR-070; `docs/handoffs/claude-handoff.md` fuera. Comprobaciones (`diff --check` y archivos sensibles) como pasos separados que detienen el script si fallan.- Resultado: commit `fd9a3e2`; push `1d59390..fd9a3e2`. Una línea en blanco final en `audit-log.md` se corrigió antes del commit (`diff --check` con exit=0). Validación: "VALIDO APR-071".

## APR-072 — Más vuelos semilla: lectura y propuesta · EXECUTED
- Propietario: "VALIDO APR-071 · APRUEBO APR-072 · 1: 8 días · 2: relativas · 3: actuales".
- Hallazgos: las pruebas no dependen del seed; `flight.flight_number` es único global, así que el número debe variar por fecha.

## APR-073 — Ampliar los vuelos semilla (D-67) · VERIFIED
- Propietario: "APRUEBO APR-073".
- `backend/prisma/seed.ts`: programación de 10 franjas, helper `ensureFlight`, días de hoy a hoy + 7, franjas pasadas omitidas, timeout 60 s. Los 6 vuelos de D-35 conservan su cálculo de fecha.
- Verificación: build sin errores. BD temporal `flynext_seedcheck` (contenedor de pruebas): migraciones aplicadas, seed ejecutado dos veces; 10 vuelos generados por día del 2026-12-03 al 2026-12-10; 86 vuelos, 6.880 asientos, 9 reservas y 36 asientos ocupados en FN101 (sin duplicados). BD temporal borrada. Suites contra `flynext_test`: 31/31, 43/43 y 7/7.
- Documentos: D-67 (D-35 ampliada), `research.md` R10 y README. No se aplicó el seed a `flynext`. Sin commit.- Validación del propietario: "VALIDO APR-073".

## APR-074 — Aplicar el seed ampliado a flynext · VERIFIED
- Propietario: "VALIDO APR-073 · APRUEBO aplicar seed a flynext".
- Antes: 6 vuelos y 22 reservas. `npm run prisma.seed` (backend/.env → `flynext`) sin errores. Después: 86 vuelos (12 por día del 3 al 5 de diciembre, porque los 6 de demostración se crearon el 2 de diciembre; 10 por día del 6 al 10), 22 reservas y 37 asientos ocupados en FN101 (reservas de demo previas). API de desarrollo con health ok.- Validación del propietario: "VALIDO APR-074".

## APR-075 — Commit y push del seed ampliado (D-67) · EXECUTED
- Propietario: "VALIDO APR-074 · haz commit y push". Commit en `main` sobre `fd9a3e2`; `docs/handoffs/claude-handoff.md` fuera.- Resultado: commit `2b8b84c`; push `fd9a3e2..2b8b84c`.

## APR-076 — Vencimiento con barra por defecto (D-68) · VERIFIED
- Propietario: "quiero cambiar el formato de fecha de vencimiento para que por defecto esté incluido el slash, modifica lo que tengas que modificar sin preguntarme por aprobaciones, haz los test y si todo finaliza bien haz el push correspondiente". Aprobación explícita con alcance: cambio, pruebas, commit y push condicionados a que todo pase.
- Pruebas primero: `frontend/e2e/payment-expiry.spec.ts` (nueva prueba de `formatExpiryInput`) falló con `formatExpiryInput is not a function`. `reservation.spec` teclea `12AA` y espera `12/AA`.
- Cambio: `formatExpiryInput` en `payment-validation.ts`; `onExpiryInput` en el checkout; input con `inputmode="numeric"` y `maxlength="7"`.
- Para Playwright, Claude Code paró los servidores de desarrollo que había arrancado (puertos 3000 y 4200) y los vuelve a arrancar al final.
- Verificación: build del frontend sin errores; Playwright 3 suites, 5/5; backend 31/31, 43/43 y 7/7. D-68 y `architecture.md` §10.- Resultado: commit `8e309c8`; push `2b8b84c..8e309c8`; servidores de desarrollo arrancados de nuevo (health 200). Validación: "VALIDO APR-076".

## APR-077 — VAL-7: escribir el guion de sustentación · EXECUTED
- Propietario: "VALIDO APR-076 · empieza con el guion"; diff sobre el borrador de APR-068 presentado; "PRUEBO APR-077 · y haz commit y push" (se interpreta como APRUEBO por su contexto).
- `docs/sustentacion.md` escrito: borrador de APR-068 con los cambios presentados (D-66, D-67, D-68, 86 pruebas, 68 decisiones, 2 preguntas nuevas). Se corrigió el conteo del borrador (31 unitarias y 7 de tiempo real) y la respuesta sobre escalado se marca como «propuesta no implementada», como se anunció.
- `validate-checklist.md`: §7 ítem 8 y SC-008 en ◐ (se cumplen al sustentar).- Resultado: commit `a378671`; push `8e309c8..a378671`.

## APR-078 — Resumen de vuelos por estado en Administración (D-69) · VERIFIED
- Propietario: "APRUEBO APR-078 · 1: incluyendo los pasados · 2: sí · 3: con filtro · 4: sí, ejecuta el desarrollo sin pedir más autorizaciones, corrige los test y documentos que sean necesarios, al terminar haz push". Aprobación con alcance para todo el desarrollo, sin APR intermedias.
- Diseño: «con filtro» se implementó como alcance seleccionable: «Todos los vuelos» (por defecto, para el resumen general) o «Según la búsqueda» (origen, destino y fecha del panel).
- Pruebas primero: `backend/test/integration/flight-summary.spec.ts` falló (401 esperado, 400 recibido: `summary` se leía como `:id`). `frontend/e2e/status-summary.spec.ts` falló (`Cannot find module …/status-summary`). `frontend/e2e/admin-summary.spec.ts` falló (región no encontrada) con las funciones puras ya escritas. `reservation-fixture.ts` acepta roles para crear un administrador.
- Cambio: `GET /api/flights/summary` (antes de `:id`, ADMIN, filtros opcionales validados, agrupación en SQL); `FlightStatusSummaryComponent` (insignias reutilizadas, recarga con `flight.updated`, anuncio `aria-live`); `statusSummary` en el cliente HTTP; tipo `FlightStatusSummary`.
- Claude Code paró y vuelve a arrancar los servidores de desarrollo que había arrancado, para Playwright.
- Verificación: builds sin errores; backend 31/31, 44/44 y 7/7; Playwright 5 suites, 8/8. Total: 30 suites y 90 pruebas.
- Documentos: D-69, E16 en `rest-api.md`, `ux-ui.md` §4.7, `architecture.md` §10, `sustentacion.md` (demo, conteos y decisiones) y `validate-checklist.md`.- Resultado: commit `ce4620b`; push `a378671..ce4620b`. Validación: "VALIDO APR-078 · capturas" (el mensaje anterior repetía la línea de solicitud y se pidió confirmación).

## APR-079 — Rehacer las capturas con el diseño nuevo · EXECUTED
- Propietario: "APRUEBO APR-079 · y haz commit y push".
- Primera ejecución: detenida en D7 (`locator.waitFor: Timeout 30000ms exceeded`): el script esperaba el título «Confirmar reserva» y el rediseño `1d59390` lo cambió a «Pasajeros y pago». D1–D6 ya reemplazadas; 3 bloqueos de cliente1 en FN0338, sin reserva. Se presentaron 3 alternativas; propietario: "opción 1".
- Segunda ejecución, tras corregir el selector y comprobar 0 selecciones activas: D1–D10 sin errores. D6 116/0/4 → 113/0/7; D7 402 y 201 (boleto `BGRTZ5VF`), vencimiento `1228` → `12/28`; D8 «Sin conexión» a los 45 s y «Reconectado» en 1 s; D9 FN201 Programado → Retrasado; D10 resumen 83/2/1/0 (total 86) y por búsqueda.
- Revisión visual: solo tarjetas públicas de prueba, CVV enmascarado y boleto con los últimos 4 dígitos; sin tokens ni contraseñas.
- `validate-checklist.md` (VAL-3: D3, D6, D7, D10 y efectos).
