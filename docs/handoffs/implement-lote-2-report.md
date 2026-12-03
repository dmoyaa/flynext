# APR-040 · Informe de revisión del lote 2

- **Estado del informe** `VERIFIED`
- **Fase** Implement · US1, selección y bloqueo temporal de asientos
- **Alcance** T025–T037
- **Agente** Codex

## Resultado

El checkpoint de US1 fue validado por el propietario. Las cinco suites de US1 pasaron contra PostgreSQL y la demo de dos sesiones de Chromium confirmó la propagación de bloqueos, liberaciones y expiraciones sin recargar. La implementación se apoya en las transacciones de PostgreSQL y publica los cambios después del commit.

La corrección posterior del aviso «Reconectado» pasó una segunda ejecución de la demo. El propietario validó la corrección y el informe y autorizó el cierre de APR-040.

## Tareas y evidencia

| Tarea | Resultado y evidencia | Archivos principales |
|---|---|---|
| T025 | Diez clientes por el mismo asiento obtuvieron un 200 y nueve 409 `SEAT_UNAVAILABLE`. El único bloqueo activo persistió y los conteos del vuelo conservaron I1 e I3. | `backend/test/integration/lock-concurrency.spec.ts` |
| T026 | Se comprobó bloqueo multiasiento atómico, límite, asientos ajenos y ocupados, vuelo cancelado, roles y ampliación sin reiniciar el vencimiento. | `backend/test/integration/lock-rules.spec.ts` |
| T027 | Pasaron la expiración por intervalo, al arrancar y al siguiente bloqueo. La desconexión del dueño conservó el bloqueo hasta vencer. | `backend/test/integration/expiration.spec.ts` |
| T028 | Se comprobó liberar uno o todos, el paso a RELEASED y la protección de los bloqueos ajenos. | `backend/test/integration/release.spec.ts` |
| T029 | Dos clientes recibieron bloqueo, liberación y expiración con versión. El aviso privado llegó solo al dueño. Un visitante pudo suscribirse al vuelo y el dashboard rechazó la suscripción anónima. | `backend/test/realtime/seats.spec.ts` |
| T030 | E4 devuelve detalle y aeronave. E5 devuelve conteos, geometría y asientos propios. Ambos leen los datos y la versión del mismo snapshot. E5 omite el vencimiento. | `backend/src/flights/`, `backend/src/seats/`, `backend/test/integration/flight-reads.spec.ts` |
| T031 | Seis casos comprobaron Cancelado > Agotado > Retrasado > Programado. | `backend/src/flights/display-status.ts`, `backend/test/unit/display-status.spec.ts` |
| T032 | La rutina compartida usa el reloj de PostgreSQL, libera los asientos y prepara los avisos de expiración. | `backend/src/expiration/expire-flight-locks.ts` |
| T033 | E6 y E7 aplican el bloqueo condicional en una transacción, respetan el límite y conservan el vencimiento al ampliar. | `backend/src/selections/`, `backend/src/flights/flight-mutation.ts` |
| T034 | E8 y E9 liberan asientos propios en una transacción y devuelven 204 cuando la selección queda vacía. | `backend/src/selections/` |
| T035 | El barrido corre al arrancar y por intervalo. Se evitó solapar barridos dentro del proceso. | `backend/src/expiration/expiration.scheduler.ts` |
| T036 | El mapa distingue cuatro estados mediante texto accesible, forma, trama e iconos. En Chromium se comprobaron flechas, Home y End, una parada Tab en la cuadrícula y ausencia de desbordamiento a 320 px. La selección se actualiza con el estado confirmado. | `frontend/src/app/features/flight/`, `frontend/src/app/app.routes.ts` |
| T037 | En la demo, las acciones quedaron bloqueadas al desconectar y se recuperaron después del snapshot. En la repetición posterior se comprobó que el aviso «Reconectado» aparece tras una caída real y permanece ausente al iniciar sesión. | `frontend/src/app/core/realtime/realtime-client.ts`, `frontend/src/app/features/flight/flight-detail.component.ts` |

## Ejecución y reproducibilidad

- Antes de implementar US1, `npm run test:integration` y `npm run test:realtime` con `--runInBand --runTestsByPath` ejecutaron las cinco suites de T025–T029. Los 15 casos fallaron por rutas o barrido aún ausentes. Tras la implementación, los mismos 15 casos pasaron.
- `npm run build` en backend y `NG_CLI_ANALYTICS=false npm run build` en frontend pasaron. La ejecución completa del backend mediante los tres scripts de npm, con `--runInBand`, dio 36 pruebas en verde (12 unitarias, 22 de integración y 2 de tiempo real).
- Se ejecutaron pruebas de frontend en Node con dependencias simuladas y luego la demo con el frontend compilado, el backend, Chromium y `flynext_test`. Se usaron dos contextos independientes con los usuarios de demo y un vuelo temporal que se retiró al terminar.
- Se usaron Prisma Client 7.10.1, PostgreSQL, Jest, Socket.IO, Angular y Playwright. Se consultaron las skills autorizadas `prisma-client-api` e `impeccable`.
- La demo comprobó el guion 1–4 del quickstart. La segunda sesión forzó una petición HTTP para simular un intento desactualizado porque el mapa deshabilita correctamente los asientos ajenos. La petición obtuvo 409 y ambas sesiones vieron la expiración. También se comprobaron liberación explícita, desconexión y reconexión sin recargar.

## Incidencias y decisiones

- La primera compilación de las mutaciones devolvió TS2322 por el tipo inferido de `displayStatus`. Se corrigió el tipo de retorno y se repitieron compilación y pruebas.
- El primer intento de descarga de Chromium falló con `EAI_AGAIN` dentro del sandbox. La descarga fuera del sandbox terminó correctamente. Faltaban cuatro bibliotecas compartidas, obtenidas al extraer tres paquetes de Ubuntu en `/tmp` con autorización. No fue necesario instalar paquetes del sistema.
- Si una transacción expira bloqueos y asigna un asiento, el primer delta incluye el estado final de todos los asientos afectados por esa versión. Eso permite descartar eventos duplicados de la misma versión sin perder cambios.
- Se completó la revisión focalizada del mapa de US1 en escritorio y móvil. La revisión transversal de accesibilidad y responsive de la aplicación corresponde a T061.

El [registro de auditoría](../governance/audit-log.md) contiene las validaciones previas. El [handoff](current-state.md) mantiene el estado del lote y el siguiente paso.
