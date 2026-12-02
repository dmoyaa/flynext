# Uso de Inteligencia Artificial

> Entregable obligatorio [PDF p.3 §6.1]. Documento vivo: se actualiza en cada fase SDD.
> Regla: solo hechos verificables con evidencia en `docs/governance/audit-log.md`. Sin métricas inventadas.

## 1. Herramientas y versiones

| Herramienta | Versión | Uso |
|---|---|---|
| Claude Code (modelo Claude Opus 5.5) | 2.1.334 | Constitution, Specify, Clarify, Plan, Tasks y auditoría independiente |
| OpenAI Codex CLI | 0.173.0 | Implement y Validate (fases futuras) |
| GitHub Spec Kit (`specify-cli`) | 1.4.7, fijada | Estructura SDD, plantillas y skills para Claude y Codex |
| Atlassian MCP (conector de claude.ai) | — | Inspección y creación del backlog Jira (FLYN) |

## 2. Metodología: Spec-Driven Development con humano en el bucle

- Fases: Constitution → Specify → Clarify → Plan → Tasks → Implement → Validate.
- Gobernanza: Principio 0 (*deny by default*). Cada acción de un agente requiere una solicitud APR-NNN, la aprobación del propietario, la ejecución, un informe de auditoría y la validación humana (`AGENTS.md`, `docs/governance/`).
- Reparto de roles: Claude Code especifica y audita; Codex implementa; el propietario aprueba.
- Las skills `speckit-*` no se invocaron en Specify. La especificación se redactó directamente siguiendo la plantilla oficial, para evitar que la skill asumiera requerimientos o generara métricas (ver §4.6).

## 3. Prompts clave

| Fase | Prompt (resumen) | Resultado |
|---|---|---|
| Specify | "Master prompt" de gobernanza SDD v2.0: reglas de aprobación, roles, Jira, prohibiciones | Protocolo APR, `AGENTS.md`, `CLAUDE.md`, registros |
| Specify | Lectura literal del PDF e inventario por página | Inventario de HU-1..HU-4, requisitos técnicos, entregables y checklist |
| Clarify | Preguntas estructuradas con opciones sobre 14 ambigüedades (AMB-01..AMB-14) | Decisiones D-14 a D-34, aprobadas por el propietario |
| Specify | Especificación con trazabilidad PDF → US → FR → AC | `specs/001-flight-reservation-realtime/spec.md` |
| Specify | Backlog Jira con contenido completo, revisado antes de crearse | FLYN-1..FLYN-14 |

## 4. Errores, propuestas subóptimas y correcciones (reales)

1. **Supuesto funcional corregido por el humano.** La IA propuso que el dueño del bloqueo de un asiento fuera una sesión anónima. El propietario lo corrigió: compra y dashboard requieren login, y el panel de administrador, un usuario con rol administrador (D-15, D-18 a D-21).
2. **Lectura del PDF.** La lectura por páginas falló por falta de `pdftoppm`. La alternativa aprobada (lectura completa) funcionó (APR-002).
3. **Fuente documental inestable.** La documentación de Codex devolvió HTTP 503 y después redirigió a otro dominio. La IA se detuvo y pidió autorización antes de seguir la redirección (APR-004, APR-006).
4. **Instalación bloqueada.** El clasificador de permisos denegó `uv tool install`. Lo ejecutó el propietario manualmente (APR-005).
5. **Incumplimientos del protocolo detectados en auditoría:** ejecución en paralelo de pasos que exigían secuencia (APR-001, APR-005), y uso de herramientas no declaradas (ToolSearch, grep, una lectura previa). Quedaron registrados como desviaciones.
6. **Conflicto entre skills y gobernanza.** Las skills de Spec Kit tienden a asumir requerimientos y proponer métricas. Se mitigó dando precedencia a `AGENTS.md` y redactando los artefactos sin invocar las skills.
7. **Conclusión incompleta en la inspección de Jira.** La IA concluyó que el proyecto no tenía campo de prioridad (APR-011), pero Jira asignó "Medium" por defecto al crear las incidencias (APR-012). La prioridad se gestiona con etiquetas (D-38).
8. **Inconsistencias menores pendientes:** FR-021 está redactado "no MUST" en lugar de "MUST NOT", y FLYN-6 cita FR-026, que la especificación clasifica como transversal.

## 5. Impacto (cualitativo, con evidencia)

- Trazabilidad completa PDF → historia → FR/AC → Jira (tabla de Trazabilidad de la especificación y `docs/jira-mapping.md`).
- Ambigüedades resueltas antes de diseñar: 14 identificadas y decididas por el humano (decision-log).
- No se miden ahorros de tiempo: no hay una línea base comparable registrada.

## 6. Pendiente por fase
- Plan, Tasks, Implement y Validate: se añadirán prompts, errores y correcciones reales de cada fase.
