# APR-043 · Informe de cierre del lote 4

- **Estado del informe** `VERIFIED`
- **Fase** Implement · US3, búsqueda y estado de vuelos · US4, dashboard
- **Alcance** T048–T058
- **Agente** Codex

## Resultado

Los checkpoints de US3 y US4 fueron validados por el propietario. Las diez comprobaciones de backend pasaron y la demo de Chromium confirmó que la búsqueda refleja cambios de estado sin recargar, que cancelar conserva las reservas confirmadas y que el dashboard actualiza la ocupación.

## Tareas y evidencia

| Tarea | Resultado y evidencia | Archivos principales |
|---|---|---|
| T048 | E3 incluye el inicio del día local, excluye el inicio del siguiente, filtra por ruta, ordena por salida, devuelve lista vacía y rechaza fechas inválidas. | `backend/test/integration/search.spec.ts` |
| T049 | E13 exige administrador, permite transiciones autorizadas y mantiene Cancelado como estado final. La cancelación libera los bloqueos y conserva los asientos ocupados y su reserva. | `backend/test/integration/flight-status.spec.ts` |
| T050 | La sala pública recibe `flight.updated` ante el cambio administrativo y al entrar o salir de Agotado. | `backend/test/realtime/flights.spec.ts` |
| T051 | E3 convierte el día de Bogotá a un rango UTC semiabierto y devuelve resultados ordenados. | `backend/src/flights/bogota-day.ts`, `backend/src/flights/flights.service.ts` |
| T052 | E13 cancela en una transacción con el orden vuelo → selección → asientos y publica al confirmar el commit. | `backend/src/flights/cancel-flight-selections.ts`, `backend/src/flights/flight-mutation.ts` |
| T053 | La búsqueda por ruta y fecha muestra resultados, un estado vacío con acción y cambios sin reordenar. | `frontend/src/app/features/search/`, `frontend/src/app/features/flight/flight-list.service.ts` |
| T054 | La administración permite cambiar el estado y pide confirmación antes de cancelar. La vista previa de solo lectura cuenta selecciones activas y exige rol administrador. | `frontend/src/app/features/admin/`, `backend/src/flights/flights.controller.ts` |
| T055 | E12 exige token y sus conteos coinciden con E5 después de bloquear, liberar, expirar, confirmar y cancelar. | `backend/test/integration/occupancy.spec.ts` |
| T056 | Un visitante recibe rechazo al suscribirse al dashboard. El usuario autenticado recibe los conteos tras bloqueo, liberación, expiración y confirmación. | `backend/test/realtime/dashboard.spec.ts` |
| T057 | E12 lee versión y conteos en un mismo snapshot. Todas las mutaciones de inventario publican `occupancy.changed` tras el commit. | `backend/src/seats/`, `backend/src/flights/flight-mutation.ts` |
| T058 | El dashboard exige autenticación, muestra conteos con porcentajes y tramas compartidas con el mapa, y anuncia cambios tras una pausa de dos segundos. | `frontend/src/app/features/dashboard/`, `frontend/src/styles/global.css` |

## Ejecución y resultados

- La línea base de las cinco suites dio siete fallos por las rutas E3, E12 y E13 ausentes y tres éxitos por comportamiento ya implementado. Después de implementar el backend, las mismas suites pasaron los siete casos de integración y los tres de tiempo real contra `flynext_test`.
- Pasaron `npm run build` en backend y `NG_CLI_ANALYTICS=false npm run build` en frontend. Las suites usaron los scripts `npm run test:integration` y `npm run test:realtime` con `--runInBand --runTestsByPath`.
- La demo de Chromium usó vuelos temporales en `flynext_test`. Cambiar un vuelo a Retrasado actualizó la búsqueda sin recargar ni reordenar. Antes de cancelar, el diálogo indicó una selección activa para dos asientos. La cancelación los liberó y mantuvo una plaza ocupada y su reserva. El dashboard exigió login y actualizó el conteo al bloquear, liberar y confirmar.
- Se revisaron las tres vistas a 320 px. La tabla de administración conserva desplazamiento horizontal dentro de su contenedor.

## Publicación

El lote 4 añade `GET /api/flights/:id/status` como vista previa administrativa de solo lectura. Las rutas existentes conservaron su contrato. Este lote no añade migraciones. Para publicar el lote junto con US2 se incluye la migración del resumen del boleto descrita en el [informe de APR-041](implement-lote-3-report.md).

El propietario validó este informe y autorizó cerrar APR-043. La publicación de los lotes 3 y 4 fue autorizada en APR-044. El [registro de auditoría](../governance/audit-log.md) recoge ambas decisiones.
