# Checklist de Validate — PDF §5–§7

> Transcripción del PDF `docs/source/Prueba Técnica - Sistema de Reservas de Vuelos en Tiempo Real.pdf` (p.2–4), a partir del texto aportado por el propietario en el chat (APR-058). El PDF sigue siendo la fuente de verdad. Estado inicial al 2026-12-02; se actualiza en cada lote de Validate con su APR.

## §7 Checklist de entrega (autoevaluación del candidato)

| # | Ítem (texto del PDF) | Spec | Estado inicial | Lote |
|---|---|---|---|---|
| 1 | El backend compila/ejecuta correctamente sin errores en consola. | NFR-004 | ✔ Cumplido (APR-059: build sin errores, consola sin errores ni advertencias, 80 pruebas en verde) | VAL-1 |
| 2 | El frontend permite visualizar vuelos y el mapa interactivo de asientos. | FR-009 | ✔ Cumplido (VAL-3: D3, D9) | VAL-3 |
| 3 | La selección de asientos se refleja en tiempo real entre dos pestañas/navegadores abiertos simultáneamente. | SC-004 | ✔ Cumplido (VAL-1 y VAL-3: D3, D6, D7) | VAL-1, VAL-3 |
| 4 | Se gestiona el tiempo límite de bloqueo temporal del asiento. | SC-003 | ✔ Cumplido (VAL-1: `expiration`, `confirm-expiry-race`, `confirm-rules`; UI: «Se libera si no confirmas a tiempo») | VAL-1, VAL-3 |
| 5 | El archivo README.md incluye los pasos detallados de instalación y ejecución. | SC-007 | ✔ Cumplido (T059, T063; VAL-4: instalación, arquitectura y enlaces a `docs/`) | VAL-4 |
| 6 | Los archivos obligatorios docs/ia.md y docs/architecture.md están completados detallando la interacción con IA y la arquitectura del sistema. | §6.1, §6.2 | ✔ Cumplido (APR-065: `ia.md` con herramientas, prompts, errores 1–25 y la estimación del propietario; `architecture.md` con riesgos nuevos y §10 de diferencias con el diseño) | VAL-4, VAL-6 |
| 7 | El código está limpio, con un buen manejo de errores y separación de responsabilidades. | NFR-004 | ✔ Cumplido (VAL-5): TypeScript `strict`, módulos NestJS por dominio, errores de dominio con códigos, D2 corregido (D-65), 82 pruebas en verde. Sin lint ni formato: desviación aceptada (D-63) | VAL-2, VAL-5 |
| 8 | Preparación para la sustentación oral de 30 minutos (defensa de arquitectura y decisiones tomadas). | — | ◐ Guion preparado (`docs/sustentacion.md`, APR-077); se cumple al sustentar | VAL-7 |

## §5 README.md (requisitos)
1. Instrucciones claras para ejecutar el proyecto de forma local.
2. Diagrama o explicación breve de la arquitectura elegida.
3. Resumen general del proyecto y enlace a la documentación detallada en `docs/`.

Estructura sugerida: `backend/`, `frontend/`, `shared/` (opcional, no usado: dos proyectos independientes, R1), `docs/ia.md`, `docs/architecture.md`, `README.md`.

## §6.1 docs/ia.md (requisitos)
1. Herramientas de IA utilizadas: nombre y versión/modelo.
2. Prompts y casos de uso: ejemplos de prompts clave (código, arquitectura o pruebas).
3. Refactorización y criterio propio: casos de código incorrecto o subóptimo de la IA y su corrección.
4. Impacto: estimación del tiempo ahorrado y áreas de mayor valor (dato que aporta el propietario; no se inventan métricas).

## §6.2 docs/architecture.md (requisitos)
- Diagrama de arquitectura (gráfico o Mermaid): cliente, servidor, WebSockets/SSE, base de datos.
- Justificación de la arquitectura.
- Manejo de concurrencia y estado en tiempo real: bloqueo de asientos y prevención de double booking.
- Decisiones técnicas clave: librerías, protocolos y estrategias de persistencia/caché.

## Criterios de éxito de la spec
SC-001 a SC-009 (`specs/001-flight-reservation-realtime/spec.md`). SC-008 = los 8 ítems de §7; SC-009 = AC-001 a AC-032 con evidencia reproducible (matriz en VAL-2).

## Evidencia automática (VAL-1, APR-059)
Contra `flynext_test`: unitarias 4 suites, 30/30; integración 12 suites, 42/42; tiempo real 5 suites, 6/6; Playwright 2/2. Total: 23 suites, 80 pruebas. Tras VAL-5: 25 suites y 82 pruebas (ver «Hallazgos abiertos»).

## Matriz AC → evidencia (VAL-2, APR-060)
Leyenda: ✔ prueba automática; ◐ parcial (backend probado; falta parte de UI o un caso HTTP); 🖥 depende de la UI (demo con capturas en VAL-3).

| AC | Evidencia | Estado |
|---|---|---|
| AC-001 | `flight-reads` (E5), `realtime/seats` | ✔ |
| AC-002 | `realtime/seats`, E2E `reservation` | ✔ |
| AC-003 | `lock-concurrency` (10 clientes) | ✔ |
| AC-004 | `expiration`, `realtime/seats`, `realtime/dashboard` | ✔ |
| AC-005 | `release`, `realtime/seats` | ✔ |
| AC-006 | `lock-rules`; VAL-3 D4 (la UI deshabilita el asiento ajeno; mensaje «acaba de ser tomado» ante carrera) | ✔ |
| AC-007 | `lock-rules` | ✔ |
| AC-008 | `auth` (401); VAL-3 D1 (diálogo «Inicia sesión para seleccionar asientos») | ✔ |
| AC-009 | `flight-reads`; VAL-3 D3 (leyenda con ✓, candado y ✕) | ✔ |
| AC-010 | `lock-rules` | ✔ |
| AC-011 | `confirm-rules`, `booking-code`, E2E | ✔ |
| AC-012 | `realtime/confirm`, `realtime/dashboard`, E2E | ✔ |
| AC-013 | `confirm-rules` | ✔ |
| AC-014 | `confirm-concurrency` (8 concurrentes) | ✔ |
| AC-015 | `payment`, `payment-expiry`; VAL-3 D7 (mensajes por campo; bloqueo conservado) | ✔ |
| AC-016 | `payment`; VAL-3 D7 (402, aviso y bloqueos intactos en el dashboard) | ✔ |
| AC-017 | `confirm-rules` | ✔ |
| AC-018 | `confirm-expiry-race` (±5 y ±20 ms) | ✔ |
| AC-019 | `confirm-rules` | ✔ |
| AC-020 | `search`, E2E | ✔ |
| AC-021 | `search`; VAL-3 D2 («No hay vuelos de …») | ✔ |
| AC-022 | `flight-status`, `realtime/flights` | ✔ |
| AC-023 | `realtime/flights` | ✔ |
| AC-024 | `flight-status` (admin y PATCH de un cliente → 403 `FORBIDDEN_ROLE`); VAL-3 D9 | ✔ |
| AC-025 | `flight-status`; `realtime/cancellation` (aviso privado `FLIGHT_CANCELLED` y liberación difundida) | ✔ |
| AC-026 | `occupancy` | ✔ |
| AC-027 | `realtime/dashboard` | ✔ |
| AC-028 | `occupancy` (compara con E5) | ✔ |
| AC-029 | `occupancy`; VAL-3 D1 (redirección a `/login?returnUrl=…`) | ✔ |
| AC-030 | `flight-reads` (E5) | ✔ |
| AC-031 | `expiration`; VAL-3 D8 («Reconectado» en 1 s, selección conservada) | ✔ |
| AC-032 | VAL-3 D8 («Sin conexión» a los 45 s, acciones deshabilitadas) | ✔ |

Resumen tras VAL-5: ✔ 32 de 32. (Corrección: AC-024 ya tenía prueba HTTP del PATCH de un cliente; la matriz de VAL-2 lo marcó ◐ por error.)

## Criterios de éxito
| SC | Evidencia | Estado |
|---|---|---|
| SC-001 | `lock-concurrency` | ✔ |
| SC-002 | `confirm-concurrency` | ✔ |
| SC-003 | `expiration`, `confirm-rules` | ✔ |
| SC-004 | `realtime/*`, E2E; VAL-3 D3, D7 | ✔ |
| SC-005 | `occupancy`, `realtime/dashboard`; VAL-3 D6 | ✔ |
| SC-006 | `realtime/flights`; VAL-3 D9 | ✔ |
| SC-007 | T063 (clon limpio, APR-045) | ◐ repetir con el commit actual o aceptar T063 |
| SC-008 | Checklist §7 | ◐ Ítems 1–7 ✔; ítem 8 con guion preparado, se cumple al sustentar |
| SC-009 | Esta matriz | Pendiente de VAL-3 |

## Desviaciones del contrato
- `GET /api/flights/:id/status`: aprobado en el lote 4 como endpoint administrativo de solo lectura; no figura en E1–E14.
- `selection.ended` incluye `seatVersion` (D3); no figura en `contracts/realtime-events.md`.

## Demo con capturas (VAL-3, APR-062 y APR-063)
Entorno `flynext` (desarrollo), Chromium sin interfaz, contextos `cliente1`, `cliente2` y `admin`. Capturas en `docs/validation/screenshots/` (solo datos de demo).

| # | Resultado | Cubre | Capturas |
|---|---|---|---|
| D1 | Visitante: diálogo «Inicia sesión para seleccionar asientos»; dashboard → `/login?returnUrl=…` | AC-008, AC-029 | `D1-*` |
| D2 | «No hay vuelos de BOG a MDE el dom, 20 de dic.» | AC-021 | `D2-*` |
| D3 | cliente1 bloquea 1D; cliente2 lo ve bloqueado sin recargar; leyenda con ✓, candado y ✕; contador «Tiempo para confirmar: 5:00» (D-66) | §7 ítems 2–3, SC-004, AC-002, AC-009 | `D3-*` |
| D4 | El asiento ajeno aparece deshabilitado para cliente2 | AC-006 | `D4-*` |
| D5 | 5.º asiento → «Máximo 4 asientos por reserva.» | AC-007 | `D5-*` |
| D6 | Dashboard 116/0/4 → 115/1/4 → 112/4/4 → 113/3/4 → 113/0/7 (suma 120; coincide con el mapa) | SC-005, AC-027, AC-028 | `D6-*` |
| D7 | Mensajes por campo; vencimiento tecleado `1228` → `12/28` (D-68); tarjeta de rechazo → 402 con bloqueos intactos; aprobación → 201 y boleto; cliente2 ve el asiento ocupado | AC-011, 012, 015, 016 | `D7-*` |
| D8 | Offline → «Sin conexión» a los 45 s (heartbeat de Socket.IO) y acciones deshabilitadas; online → «Reconectado» en 1 s con la selección conservada | AC-031, AC-032 | `D8-*` |
| D9 | Admin cambia FN201 a Programado y de vuelta a Retrasado; la búsqueda abierta lo refleja sin recargar | SC-006, AC-022 | `D9-*` |
| D10 | Resumen por estado en Administración: todos los vuelos (83 / 2 / 1 / 0 agotados; total 86) y según la búsqueda BOG → MDE del 4 de diciembre | D-69 | `D10-*` |

Efectos en `flynext`: reserva de demo `ZRGCJB0E` (FN302, 3 asientos); FN201 queda en DELAYED; 0 selecciones activas.

Capturas rehechas con el diseño nuevo (APR-079, vuelo FN0338 BOG → MDE del 4 de diciembre, 06:00): efectos en `flynext`: reserva de demo `BGRTZ5VF` (FN0338, 3 asientos); FN201 queda en DELAYED; 0 selecciones activas. FN0338 ya estaba Retrasado y con 4 asientos ocupados antes de la ejecución. En `D7-rechazo` la cabecera fija aparece a media altura: es un efecto de la captura de página completa tras desplazarse al aviso.

## Hallazgos abiertos (VAL-5, APR-066)
- D2 corregido (D-65): `runInTransaction` registra y no propaga un fallo de `publish()` tras el commit. Regresión `test/unit/run-in-transaction.spec.ts` (falló antes de la corrección con «socket caído» y pasa después).
- AC-025: `test/realtime/cancellation.spec.ts` (aviso privado `FLIGHT_CANCELLED` al dueño, `seats.changed` al observador, sin aviso al observador).
- D3: `selection.ended` con `seatVersion` en `contracts/realtime-events.md` (D-61) y E15 en `contracts/rest-api.md` (D-62).
- D4: D-60 a D-65 en `decision-log`.
- Lint y formato: se mantiene la desviación (D-63).
- Pruebas tras VAL-5 contra `flynext_test`: unitarias 5 suites, 31/31; integración 12, 42/42; tiempo real 6, 7/7 (backend: 23 suites, 80 pruebas) + Playwright 2 suites, 2/2 (APR-059): 25 suites y 82 pruebas.

## Contador de expiración (APR-070, D-66)
- `Selection` expone `expiresAt` y `serverTime`; el panel y el checkout muestran el tiempo restante con avisos a 1:00 y 0:30. Pruebas: `integration/selection-timing`, `e2e/countdown` y el paso añadido a `e2e/reservation`.
- Pruebas tras APR-070 contra `flynext_test`: unitarias 5 suites, 31/31; integración 13, 43/43; tiempo real 6, 7/7; Playwright 3 suites, 4/4. Total: 27 suites y 85 pruebas. La E2E cubre el rediseño del propietario (`1d59390`) y renueva la evidencia de §7 ítems 2 y 3.
- Pendiente: rehacer las capturas D1–D9 con el diseño nuevo (APR aparte).
## Resumen por estado del administrador (APR-078, D-69)
- `GET /api/flights/summary` (E16) y tarjetas en Administración con alcance «Todos los vuelos» o «Según la búsqueda». Pruebas: `integration/flight-summary` (401, 403, 400, conteos y agotado), `e2e/status-summary` (funciones puras) y `e2e/admin-summary` (cambio en vivo).
- Pruebas tras APR-078 contra `flynext_test`: unitarias 5 suites, 31/31; integración 14, 44/44; tiempo real 6, 7/7; Playwright 5 suites, 8/8. Total: 30 suites y 90 pruebas.
