# APR-041 · Informe de revisión del lote 3

- **Estado del informe** `VERIFIED`
- **Fase** Implement · US2, confirmación de la reserva y boleto
- **Alcance** T038–T047
- **Agente** Codex

## Resultado

El propietario validó T038–T047 y el checkpoint de US2. Ocho confirmaciones concurrentes de una selección produjeron una sola reserva y devolvieron el mismo boleto. En dos sesiones de Chromium, la confirmación dejó los asientos como ocupados para el segundo cliente sin recargar. El pago rechazado mantuvo el bloqueo y la expiración durante el checkout impidió otro envío.

Los cambios de US2 siguen locales. El commit `6d0d0f8` publicado bajo APR-042 contiene los lotes 1 y 2.

## Tareas y evidencia

| Tarea | Resultado y evidencia | Archivos principales |
|---|---|---|
| T038 | Pasaron 18 casos unitarios sobre Luhn de 13 a 19 dígitos, vencimiento vigente, CVV, titular, tarjeta de rechazo y código Crockford. | `backend/test/unit/payment.spec.ts`, `backend/test/unit/booking-code.spec.ts` |
| T039 | Ocho peticiones concurrentes devolvieron un 201 y siete 200 con el mismo boleto, una sola reserva y un solo incremento de versión. | `backend/test/integration/confirm-concurrency.spec.ts` |
| T040 | Pasaron el importe, los últimos cuatro dígitos, la revisión de datos persistidos y logs capturados, y los casos de expiración, pago inválido o rechazado, propietario incorrecto, vuelo cancelado y pasajeros incompletos. También se comprobó el acceso del dueño y la estabilidad del boleto tras un cambio del vuelo. | `backend/test/integration/confirm-rules.spec.ts` |
| T041 | Cuatro casos próximos al vencimiento comprobaron un resultado coherente por selección: reserva y ocupación completas o expiración y liberación completas. | `backend/test/integration/confirm-expiry-race.spec.ts` |
| T042 | El segundo cliente Socket.IO recibió `seats.changed CONFIRMED` y el mapa mostró los asientos ocupados. | `backend/test/realtime/confirm.spec.ts` |
| T043 | El validador devuelve solo `cardLast4` para pagos aceptados. El generador produce ocho caracteres del alfabeto Crockford. | `backend/src/bookings/payment.ts`, `backend/src/bookings/booking-code.ts` |
| T044 | E10 valida el pago simulado antes de la transacción. Confirma de forma atómica e idempotente y publica tras el commit. Una colisión real se recuperó en el segundo intento. Cuatro colisiones consecutivas agotaron tres reintentos con rollback. | `backend/src/bookings/bookings.service.ts`, `backend/src/bookings/bookings.controller.ts` |
| T045 | E11 devuelve el boleto al dueño y deniega el acceso a otro cliente. Una reserva nueva conserva el resumen del vuelo que tenía al confirmarse. | `backend/src/bookings/booking-ticket.ts`, `backend/src/bookings/bookings.service.ts` |
| T046 | Checkout con pasajero por asiento, pago ficticio, errores por campo y foco en el resumen. En Chromium, dos envíos del formulario produjeron una sola solicitud. El 402 conservó los bloqueos y la expiración retiró el formulario sin crear otra reserva. | `frontend/src/app/features/checkout/` |
| T047 | Boleto con foco en «Reserva confirmada», código seleccionable y talón perforado. En Chromium se comprobó el diseño a 320 px y la impresión sin cabecera ni acciones. | `frontend/src/app/features/ticket/`, `frontend/src/styles/global.css` |

## Ejecución y despliegue

- Antes de implementar el backend, las dos suites unitarias se detuvieron al importar los módulos pendientes. Los 13 casos de integración y el caso de tiempo real devolvieron 404 en E10.
- Después de implementar, `prisma generate` y `npm run build` pasaron. Los scripts `npm test`, `npm run test:integration` y `npm run test:realtime` con `--runInBand --runTestsByPath` dieron 18, 13 y 1 pruebas de US2 en verde.
- La compilación de Angular pasó con `NG_CLI_ANALYTICS=false npm run build`. La demo de Chromium usó `flynext_test`, dos sesiones independientes, un vuelo temporal y los usuarios de demo. Se verificaron error 402, confirmación 201, boleto privado, ocupación en tiempo real, expiración, foco y vista de impresión.
- Se usaron Prisma Client 7.10.1, PostgreSQL, NestJS, Jest, Angular, Socket.IO y Playwright. Se consultaron las skills autorizadas `prisma-client-api` e `impeccable`.
- La migración `20261203020000_booking_ticket_snapshot` añade `booking.ticket_flight` como JSONB nullable. Se aplicó con `prisma migrate deploy` exclusivamente en `flynext_test`. Al desplegar US2, aplicar la migración en la base de destino y generar Prisma Client antes de compilar. Las reservas semilla sin snapshot usan el resumen disponible del vuelo.

## Incidencias y decisiones

- El primer guion para forzar una colisión llegó al publicador desde un contexto NestJS sin gateway inicializado. La repetición autorizada con la aplicación HTTP en loopback confirmó el reintento y el rollback al agotar los intentos.
- El resumen persistido del boleto contiene datos del vuelo. El único dato de la tarjeta guardado en la reserva es `cardLast4`. El checkout mantiene los campos de pago en el formulario y los limpia al confirmar.
- La revisión visual del checkout y boleto cubrió escritorio y 320 px, junto con la vista de impresión del boleto. La revisión transversal de la aplicación corresponde a T061.

El propietario validó este informe y autorizó cerrar APR-041. Las validaciones constan en el [registro de auditoría](../governance/audit-log.md).
