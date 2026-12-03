# Uso de Inteligencia Artificial

> Entregable obligatorio [PDF p.3 §6.1]. Documento vivo: se actualiza en cada fase SDD.
> Regla: solo hechos verificables con evidencia en `docs/governance/audit-log.md`. Sin métricas inventadas.

## 1. Herramientas y versiones

| Herramienta | Versión | Uso |
|---|---|---|
| Claude Code (modelo Claude Opus 5.5) | 2.1.334 | Constitution, Specify, Clarify, Plan, Tasks, auditoría independiente, diagnóstico y corrección del bug de checkout (FLYN-15) y Validate (D-59) |
| OpenAI Codex CLI | 0.173.0 | Implement (lotes 1 a 5) |
| GitHub Spec Kit (`specify-cli`) | 1.4.7, fijada | Estructura SDD, plantillas y skills para Claude y Codex |
| Atlassian MCP (conector de claude.ai) | — | Inspección y creación del backlog Jira (FLYN) |

## 2. Metodología: Spec-Driven Development con humano en el bucle

- Fases: Constitution → Specify → Clarify → Plan → Tasks → Implement → Validate.
- Gobernanza: Principio 0 (*deny by default*). Cada acción de un agente requiere una solicitud APR-NNN, la aprobación del propietario, la ejecución, un informe de auditoría y la validación humana (`AGENTS.md`, `docs/governance/`).
- Reparto de roles: Claude Code especifica y audita; Codex implementa; el propietario aprueba.
- Las skills `speckit-*` no se invocaron ni en Specify, ni en Plan, ni en Tasks. Los artefactos se redactaron directamente siguiendo las plantillas oficiales, para evitar que la skill asumiera requerimientos o generara métricas (ver §4.6).

## 3. Prompts clave

| Fase | Prompt (resumen) | Resultado |
|---|---|---|
| Specify | "Master prompt" de gobernanza SDD v2.0: reglas de aprobación, roles, Jira, prohibiciones | Protocolo APR, `AGENTS.md`, `CLAUDE.md`, registros |
| Specify | Lectura literal del PDF e inventario por página | Inventario de HU-1..HU-4, requisitos técnicos, entregables y checklist |
| Clarify | Preguntas estructuradas con opciones sobre 14 ambigüedades (AMB-01..AMB-14) | Decisiones D-14 a D-34, aprobadas por el propietario |
| Specify | Especificación con trazabilidad PDF → US → FR → AC | `specs/001-flight-reservation-realtime/spec.md` |
| Specify | Backlog Jira con contenido completo, revisado antes de crearse | FLYN-1..FLYN-14 |
| Plan | Verificación de skills de terceros (fuente, licencia, versión, comportamiento) antes de instalarlas | `docs/skills.md`; Impeccable y 2 skills de Prisma instaladas con controles (APR-021, APR-022) |
| Plan | Research con alternativas por tema y decisión humana | `research.md` R1–R10; D-44 |
| Plan | Redacción directa de plan, modelo, contratos, UX/UI y arquitectura, con borrador completo antes de cada escritura | APR-025 a APR-028; D-47 a D-52 |
| Tasks | Descomposición del diseño aprobado en tareas por historia, con las pruebas primero y trazabilidad FR/AC → Jira | `tasks.md` T001–T065; D-53 a D-58 (APR-033) |
| Tasks | Verificación de cobertura por script (FR, AC, SC, endpoints, eventos, invariantes) | 2 huecos detectados y corregidos (APR-035) |
| Implement | Retomar APR-039, verificar en PostgreSQL el índice único parcial y el `CHECK` de T010 y continuar con el seed idempotente de T011 | Ambas restricciones se comprobaron. Dos ejecuciones del seed dejaron registros idénticos en siete tablas de `flynext_test` ([APR-039](governance/audit-log.md#apr-039--lote-1-de-implement--verified)) |
| Validate (bugfix) | Reproducir desde la interfaz el fallo de checkout reportado antes de atribuir una causa; matriz de variantes; corrección mínima con regresión | Causa en el campo de vencimiento (`maxlength` y formato), `normalizeExpiry`, regresión Playwright y FLYN-15 (APR-049 a APR-056) |
| Validate | Plan de validación, matriz AC/SC → evidencia y demo con capturas en dos navegadores | 23 suites y 80 pruebas en verde; 30 de 32 AC con evidencia completa (APR-057 a APR-064) |

## 4. Errores, propuestas subóptimas y correcciones (reales)

1. **Supuesto funcional corregido por el humano.** La IA propuso que el dueño del bloqueo de un asiento fuera una sesión anónima. El propietario lo corrigió: compra y dashboard requieren login, y el panel de administrador, un usuario con rol administrador (D-15, D-18 a D-21).
2. **Lectura del PDF.** La lectura por páginas falló por falta de `pdftoppm`. La alternativa aprobada (lectura completa) funcionó (APR-002).
3. **Fuente documental inestable.** La documentación de Codex devolvió HTTP 503 y después redirigió a otro dominio. La IA se detuvo y pidió autorización antes de seguir la redirección (APR-004, APR-006).
4. **Instalación bloqueada.** El clasificador de permisos denegó `uv tool install`. Lo ejecutó el propietario manualmente (APR-005).
5. **Incumplimientos del protocolo detectados en auditoría:** ejecución en paralelo de pasos que exigían secuencia (APR-001, APR-005), y uso de herramientas no declaradas (ToolSearch, grep, una lectura previa). Quedaron registrados como desviaciones.
6. **Conflicto entre skills y gobernanza.** Las skills de Spec Kit tienden a asumir requerimientos y proponer métricas. Se mitigó dando precedencia a `AGENTS.md` y redactando los artefactos sin invocar las skills.
7. **Conclusión incompleta en la inspección de Jira.** La IA concluyó que el proyecto no tenía campo de prioridad (APR-011), pero Jira asignó "Medium" por defecto al crear las incidencias (APR-012). La prioridad se gestiona con etiquetas (D-38).
8. **Inconsistencias menores, corregidas en APR-014:** FR-021 pasó de "no MUST" a "MUST NOT", y la descripción de FLYN-6 aclara que FR-026 es transversal.
9. **Push sin credenciales en WSL** (APR-017): el primer push falló porque WSL no tenía `credential.helper`. La IA no dio por bueno un "push hecho" que no aparecía en `git ls-remote`; se configuró el GCM y se verificó.
10. **Instalación de Docker** (APR-020): el prefijo `!` no admite `sudo` y el archivo de repositorio previsto no llegó a crearse. Se sustituyó por una línea `deb` equivalente, ejecutada por el propietario en su terminal.
11. **Instalador binario con efectos no declarados** (APR-022): el instalador de Impeccable no se podía inspeccionar como código fuente y creó hooks y subagentes no previstos. La IA se detuvo; el propietario decidió desactivar los hooks y conservar los subagentes (D-42).
12. **Desajuste entre una skill y la decisión de stack:** `prisma-orm-setup` usa Prisma 8 por defecto, mientras que D-44 fija 7.10.1. Se detectó en el gate de Plan y queda como riesgo para Tasks.
13. **Validación inferida** (APR-028): la IA marcó APR-027 como VERIFIED sin la validación expresa del propietario. Lo detectó antes del commit y lo revirtió.
14. **Criterio en conflicto:** los criterios UX/UI del master prompt proponían mostrar el tiempo restante, pero D-33 lo había descartado. Prevaleció la decisión humana (APR-027).
15. **Script de registros no atómico** (APR-030): un reemplazo de texto falló porque la cadena buscada aparecía dos veces, pero el commit y el push se ejecutaron igualmente porque los comandos no estaban encadenados. Se publicó un `current-state` desfasado. La IA se detuvo, informó y, con aprobación, lo corrigió en un commit aparte usando `set -e`.
16. **Información de Jira ausente en el repositorio** (APR-033): las descripciones de las incidencias técnicas solo estaban en Jira. La IA se detuvo en lugar de mapear las tareas por suposición, y el propietario autorizó una consulta de solo lectura. Así se detectó que FLYN-10 (CI) dependía de una decisión de Plan no tomada (D-58).
17. **Huecos de cobertura** (APR-035): el borrador de `tasks.md` no citaba FR-028 y no tenía una prueba explícita de I8 (un asiento ocupado no cambia). Los detectó la verificación por script y se corrigieron antes del gate.
18. **Desvío menor de texto** (APR-033): al escribir `plan.md`, la IA añadió a la línea de dependencias menciones (D-56, class-validator) que no estaban en el texto mostrado. Las declaró en el informe de auditoría.
19. **Resolución DNS durante el scaffold.** El CLI de NestJS falló con `EAI_AGAIN` al resolver `registry.npmjs.org`. Tras un reintento autorizado con el mismo error, Codex preparó manualmente los scaffolds de NestJS y Angular con aprobación del propietario. [APR-039](governance/audit-log.md#apr-039--lote-1-de-implement--verified)
20. **Aviso de reconexión durante el login.** La demo de US1 en Chromium detectó que iniciar sesión mostraba «Reconectado». Codex corrigió el manejo del cambio de token y repitió la demo para comprobar que el aviso aparecía tras una desconexión real. [APR-040](governance/audit-log.md)
21. **Pruebas en verde con un fallo real** (APR-049 a APR-053): la E2E solo escribía el vencimiento como `MM/AA`, mientras el campo truncaba `MM/AAAA` y rechazaba `MMAA`, así que el propietario no podía pagar. Se reprodujo con una matriz de variantes, se corrigió normalizando el valor y se añadió una regresión (FLYN-15).
22. **Falso positivo del script de la IA** (APR-050): la matriz de variantes contaba los campos de pasajero antes de que se renderizaran y todas las variantes parecían fallar. La IA lo detectó al ver fallar un caso que antes pasaba y corrigió el script antes de concluir.
23. **E2E contra el entorno equivocado** (APR-053): el *watch* de NestJS de desarrollo relanzó la API al recompilar y Playwright no pudo levantar la suya (`EADDRINUSE`), por lo que la prueba corrió contra la BD de desarrollo. Se detectó en el log y se repitió con los procesos detenidos por el propietario.
24. **Sitio de Jira equivocado** (APR-054): Codex buscó el proyecto FLYN en otro sitio de Atlassian y no pudo crear el bug. Al retomar, se comprobó el sitio registrado en `docs/jira-mapping.md` antes de escribir.
25. **Selectores frágiles en la demo** (APR-062): dos escenarios fallaron por el script (un selector ambiguo y una página que exige buscar antes de mostrar la tabla). No se reintentaron dentro de la misma aprobación; se repitieron en APR-063.

## 5. Impacto (cualitativo, con evidencia)

- Trazabilidad completa PDF → historia → FR/AC → Jira (tabla de Trazabilidad de la especificación y `docs/jira-mapping.md`).
- Ambigüedades resueltas antes de diseñar: 14 identificadas y decididas por el humano (decision-log).
- La IA no mide ahorros de tiempo: no hay una línea base comparable registrada. La única estimación es la del propietario (abajo).
- Plan: 0 referencias rotas entre spec, decisiones y artefactos de diseño (verificación del gate, APR-030).
- Accesibilidad: contrastes de la paleta calculados con la fórmula WCAG, no estimados (`ux-ui.md` §2.1).
- Tasks: cobertura verificada FR 30/30, AC 32/32, SC 7/7, endpoints 14/14, eventos 4/4 e invariantes 9/9 (APR-035).
- La prueba de concurrencia obtuvo un bloqueo y nueve rechazos en diez peticiones simultáneas. [APR-040](governance/audit-log.md)
- La prueba Playwright versionada comprobó en dos sesiones que el bloqueo y la ocupación del asiento se propagaban hasta la emisión del boleto. El arranque se reprodujo desde un clon temporal siguiendo el README. En esa instalación, `npm ci` reportó 18 vulnerabilidades moderadas en las dependencias del frontend. [APR-045](governance/audit-log.md#apr-045--lote-5-de-implement-polish--pending_review)
- Validate: 23 suites y 80 pruebas en verde (unitarias, integración, tiempo real y Playwright) y 30 de 32 criterios de aceptación con evidencia completa, incluida una demo con capturas en dos navegadores (`docs/handoffs/validate-checklist.md`).
- **Estimación del propietario** (2026-12-03): el uso de IA le ahorró **entre 2 y 3 semanas** de trabajo, con un valor especialmente importante en el **diseño UX** y en el **testeo de la aplicación**. Es una estimación personal, sin una línea base medida.

## 6. Pendiente por fase
- Validate en curso (D-59): quedan VAL-5 (hallazgos D2–D4 y pruebas de AC-024 y AC-025), VAL-6 (informe, gate y Jira) y VAL-7 (sustentación).
