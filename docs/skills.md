# Skills de agentes — verificación (PL-2)

> Verificado el 2026-12-02 (APR-021) leyendo solo las fuentes oficiales. **Ninguna skill está instalada.**
> Contenido de terceros tratado como datos no confiables. La instalación de cualquier skill requiere una APR propia, con inspección previa de sus archivos.

## 1. Inventario

| Skill | Fuente | Licencia | Versión verificable | Propósito | Claude Code | Codex | Dependencias / instalación | Riesgos | Fase | Recomendación |
|---|---|---|---|---|---|---|---|---|---|---|
| Impeccable | github.com/pbakaus/impeccable (autor: Paul Bakaus) | Apache-2.0 | Sin release publicada; fijar por commit | Vocabulario de diseño UX/UI: shape, critique, audit, polish… (24 comandos) | Sí (declarado) | Sí (declarado) | `npx impeccable install --providers=claude,codex --scope=project`; binario del engine en `~/.impeccable/bin/`; escribe `.impeccable/`, `PRODUCT.md`, `DESIGN.md` | **Hooks que se ejecutan aunque se denieguen los comandos del modelo**; descarga de binario; telemetría activa por defecto; *live mode* ejecuta scripts de `package.json` | Plan (dirección), Implement, Validate (audit) | **RECOMENDADA con condiciones** (ver §2) |
| angular-developer | github.com/angular/skills (org `angular`, oficial por inferencia) | **No declarada** | Sin release | Código Angular actual (signals, forms, routing, testing) | No mencionado (formato SKILL.md genérico) | No mencionado | `npx skills add …` | Sin licencia, así que no hay permiso formal de reutilización | Implement | **CONDICIONAL**: solo si se confirma la licencia; si no, documentación oficial de angular.dev |
| angular-architecture | github.com/neogenz/skills | MIT | Sin release; 7 commits, 0 estrellas | Arquitectura Angular empresarial | Sí (declarado) | No mencionado | Instalación apunta a **otro propietario** (`maximedesogus`) | Procedencia inconsistente; repo inmaduro | — | **DESCARTADA** |
| nestjs-best-practices | github.com/kadajett/agent-nestjs-skills | **No declarada** | Sin release; 33 commits | Buenas prácticas NestJS | Sí | Sí (README) | `npx skills add …` | Sin licencia | Implement | **DESCARTADA** (documentación oficial de docs.nestjs.com) |
| nodejs-backend-patterns, architecture-patterns, typescript-advanced-types, modern-javascript-patterns, javascript-testing-patterns, postgresql-table-design, sql-optimization-patterns, github-actions-templates, deployment-pipeline-design | github.com/wshobson/agents | MIT | Sin release visible | Patrones genéricos | Sí (plugins) | Sí (plugins) | Marketplace de plugins o `npx skills` / `gh skill` por skill | Plugins con hooks y MCP posibles; contenido genérico | — | **NO NECESARIA** (redundante con el conocimiento base y la documentación oficial) |
| prisma-orm-setup, prisma-client-api | github.com/prisma/skills (org oficial `prisma`) | MIT | Sin release; fijar por commit | Configuración de Prisma ORM 8 y API del cliente | No mencionado (formato SKILL.md) | No mencionado | `npx skills add prisma/skills --skill …` | Bajo; `prisma-cli` documenta Prisma 7 (no usar) | Implement | **RECOMENDADA** (solo estas dos), si Plan confirma Prisma |
| supabase-postgres-best-practices | github.com/supabase/agent-skills (org oficial `supabase`) | MIT | Release Please / CHANGELOG | Buenas prácticas de PostgreSQL genérico | Sí | No mencionado | `npx skills add …` o plugin | Bajo; notas específicas de Supabase | Plan / Implement | **OPCIONAL** (útil para el modelo de datos y el locking) |
| docker-expert | github.com/sickn33/agentic-awesome-skills (cuenta personal) | Repo MIT / CC BY 4.0; skill sin licencia propia | v21.8.0 (repo) | Dockerfiles y Compose | Sí | Sí | `gh skill install …` | Fuente "community", riesgo marcado como *critical*; catálogo agregado | — | **DESCARTADA** (documentación oficial de Docker) |

## 2. Condiciones propuestas para Impeccable (si se aprueba)
- Instalación con alcance de proyecto (`--scope=project`) y proveedores `claude,codex`.
- **Inspeccionar y aprobar los hooks** antes del primer uso. Opciones: deshabilitarlos o aprobarlos uno a uno en Codex (`/hooks`).
- **Telemetría desactivada** (`"telemetry": false` en `.impeccable/config.json`, o `DO_NOT_TRACK=1`).
- *Live mode* no se usa.
- Decidir si `PRODUCT.md`, `DESIGN.md` y `.impeccable/` se versionan, o si su contenido se integra en `docs/design/ux-ui.md` para no duplicar.

## 3. Método de instalación propuesto
- **No usar `npx skills`** (CLI de terceros no inspeccionado).
- Copiar a mano las carpetas `SKILL.md` a `.claude/skills/` y `.agents/skills/`, **fijadas a un commit** y con la licencia incluida.
- Para Impeccable, su propio instalador con las condiciones de §2.

## 4. Propuesta mínima por fase
| Fase | Skills |
|---|---|
| Plan | Impeccable (`shape`, `init`) para la dirección UX/UI · opcional: supabase-postgres-best-practices |
| Tasks | Ninguna |
| Implement (Codex) | Impeccable · prisma-orm-setup y prisma-client-api (si se confirma Prisma) · angular-developer (solo si se verifica la licencia) |
| Validate | Impeccable (`audit`, `critique`) |

## 5. Estado de instalación (APR-022)

| Skill | Estado | Versión fijada | Ubicación | Notas |
|---|---|---|---|---|
| Impeccable | **INSTALADA** | npm `impeccable@4.13.0` (tgz SHA-256 `20d528c0…033278bf`); engine `v0.1.34` linux-x64 (SHA-256 `dddba483…a18da12f`, coincide con el manifiesto) | `.claude/skills/impeccable/`, `.agents/skills/impeccable/`, `.claude/agents/impeccable-*.md` (5 subagentes); engine en `~/.impeccable/bin/0.1.34/` (fuera del repo) | **Hooks desactivados** (D-42); telemetría desactivada (`.impeccable/config.json`); *live mode* no autorizado |
| prisma-orm-setup | **INSTALADA** | prisma/skills commit `8bc720f16102b3acce16e789c027f19b26492e87` (skill v1.1.0) | `.claude/skills/` y `.agents/skills/` | Copia manual + LICENSE + SOURCE.md |
| prisma-client-api | **INSTALADA** | mismo commit (skill v7.9.1) | `.claude/skills/` y `.agents/skills/` | Copia manual + LICENSE + SOURCE.md |
| Resto del inventario | No instaladas | — | — | Ver §1 |
