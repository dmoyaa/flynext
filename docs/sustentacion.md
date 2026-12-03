# Guion de sustentación — FlyNext (30 minutos)

> PDF §7, ítem 8: defensa de la arquitectura y de las decisiones tomadas. Fuentes: `docs/architecture.md`,
> `docs/decisions/decision-log.md`, `docs/handoffs/validate-checklist.md` y `docs/ia.md`.

## 0. Comprobación previa (15 min antes)
- [ ] `docker compose up -d postgres`. API: `cd backend && npm run start:dev`. Frontend: `cd frontend && npm start`.
- [ ] `http://localhost:3000/api/health` → `{"status":"ok"}` y `http://localhost:4200` carga. La consola del backend muestra «Found 0 errors».
- [ ] **Vuelos:** el seed genera 10 vuelos diarios de hoy a hoy + 7 (D-67). Si la sustentación es después del 10 de
      diciembre, ejecutar `cd backend && npm run prisma.seed`: añade los días que faltan sin tocar las reservas.
- [ ] **Expiración en vivo (opcional):** `LOCK_TTL_SECONDS=90` en `backend/.env` (el watch recarga la API). Así se ven el
      contador, el aviso del último minuto y la liberación en 90 s.
- [ ] Dos navegadores, o una ventana normal y otra privada (el token va en `sessionStorage`, una sesión por pestaña: D-57):
      A = `cliente1`, B = `cliente2`. Una tercera pestaña con `admin`.
- [ ] Vuelo de la demo: **BOG → MDE de mañana a las 06:00** (franja 0, aeronave M, 120 asientos). Agotado: FN101 (casi
      lleno) solo sirve si su fecha aún no pasó; si no, se omite o se muestra en las capturas.
- [ ] Plan B: si falla la red o un servicio, mostrar las capturas de `docs/validation/screenshots/` (D1–D9) y la salida de las pruebas.

## 1. Problema y enfoque — 3 min
- Reto del PDF: **cero double booking** con usuarios concurrentes y **cambios visibles en tiempo real** sin recargar.
- Alcance: HU-1 a HU-4, pago simulado, dashboard y admin. Fuera de alcance: pagos reales y CRUD de vuelos (datos semilla).
- Método: **Spec-Driven Development** (Spec Kit) con humano en el bucle. Cada acción de la IA se aprobó con un ID (APR-001…)
  y quedó registrada: `approval-log`, `audit-log` y 69 decisiones en `decision-log`.

## 2. Arquitectura — 6 min
- **Monolito modular NestJS + SPA Angular** (`architecture.md` §1 y §2). Un día de plazo y un solo proceso; los módulos
  (`auth`, `flights`, `seats`, `selections`, `bookings`, `expiration`, `realtime`) separan las responsabilidades.
- **PostgreSQL como única fuente de verdad.** Las transacciones y las restricciones garantizan la no doble reserva aunque falle
  la lógica. Sin Redis: sería un segundo estado que mantener coherente.
- **REST para mutar, Socket.IO solo para push** (ADR-02). Errores HTTP claros por operación (409, 402, 403…). Socket.IO
  aporta rooms (`flights`, `flight:{id}`, `dashboard:{id}`, `user:{id}`) y reconexión automática.
- **Prisma 7 + SQL puntual** para los `UPDATE … RETURNING` condicionales.
- **Sin `shared/`:** dos proyectos independientes (R1). Los tipos se alinean con los contratos versionados en
  `specs/…/contracts/`.
- Mostrar: el diagrama Mermaid de contenedores (`architecture.md` §1.1).

## 3. Concurrencia (el núcleo) — 7 min
1. **La BD decide** (§3.1). Cada operación es una transacción `READ COMMITTED` que empieza bloqueando la fila del vuelo e
   incrementando `seat_version`. Orden fijo: **vuelo → selección → asientos** (sin deadlocks).
2. **Bloquear (§3.2):** `UPDATE flight_seat SET status='LOCKED' … WHERE id = ANY($ids) AND status='AVAILABLE'`. Si actualiza
   menos filas de las pedidas → rollback y 409. Es atómico y todo o nada para varios asientos.
3. **Red de seguridad:** `UNIQUE(booking_seat.seat_id)`, `UNIQUE(booking.selection_id)`, un índice único parcial (una
   selección ACTIVE por usuario y vuelo) y un `CHECK` de coherencia del bloqueo.
4. **Expiración (§3.5):** reloj de la BD (`clock_timestamp()`), barrido periódico, barrido al arrancar y comprobación perezosa
   en cada bloqueo y confirmación.
5. **Confirmar (§3.4):** idempotente (una doble confirmación devuelve el mismo boleto) y todo o nada. La carrera
   confirmar/expirar se decide por el bloqueo del vuelo: hay un único resultado.
6. **Tiempo real fiable sin outbox:** se emite **después del commit**; cada evento lleva `seatVersion`. El cliente descarta
   versiones viejas y, ante un hueco o una reconexión, pide el snapshot por REST. Si la emisión falla, se registra y no afecta
   a la respuesta (D-65).
- Evidencia: `lock-concurrency` (10 clientes → 1 bloqueo), `confirm-concurrency` (8 confirmaciones → 1 boleto),
  `confirm-expiry-race` (±5 y ±20 ms).

## 4. Demo en vivo — 8 min
| Paso | Acción | Qué señalar |
|---|---|---|
| 1 | Visitante: búsqueda BOG → MDE de mañana. Clic en un asiento | Pide iniciar sesión (AC-008) |
| 2 | A y B entran en el vuelo de las 06:00. A bloquea 2 asientos | B los ve bloqueados al instante; leyenda con ✓, candado y ✕; A ve «Tiempo para confirmar m:ss» (D-66) |
| 3 | Tercera pestaña: dashboard del vuelo (admin) | Los conteos cambian en vivo y suman 120 |
| 4 | A intenta un 5.º asiento | «Máximo 4 asientos por reserva.» |
| 5 | A libera uno | B y el dashboard lo ven disponible |
| 6 | Checkout de A: datos inválidos → tarjeta `4000 0000 0000 0002` | Mensajes por campo; 402 «El pago fue rechazado», bloqueos intactos |
| 7 | Tarjeta `4111 1111 1111 1111`; vencimiento tecleado `1228` | El campo muestra `12/28` (D-68); boleto con código único; B ve los asientos ocupados |
| 8 | Admin: resumen por estado con «Según la búsqueda»; FN201 a Programado y de vuelta a Retrasado, con la búsqueda BOG → CTG abierta en otra pestaña | Las tarjetas del resumen y la lista cambian sin recargar (D-69) |
| 9 | (Opcional) Con TTL de 90 s, esperar; o cortar la red | «⚠ Último minuto», «Expirando…» y liberación para todos; o «Sin conexión» y «Reconectado» |

## 5. Calidad y uso de IA — 3 min
- **90 pruebas en verde**: 31 unitarias, 44 de integración contra PostgreSQL real, 7 de tiempo real con dos clientes
  Socket.IO y 8 de Playwright (2 E2E completas, del cliente y del administrador, y 6 de funciones del frontend).
  **32 de 32 criterios de aceptación** con evidencia y el checklist del PDF verificado (`validate-checklist.md`).
- Mejoras tras el feedback del propietario en Validate: contador del tiempo restante (D-66), 10 vuelos diarios (D-67) y
  barra automática en el vencimiento (D-68) y resumen por estado en el panel de administración (D-69). Cada una se hizo con la
  prueba primero.
- Caso real: **FLYN-15**. Las pruebas pasaban, pero un usuario no podía pagar escribiendo `MM/AAAA`. Se reprodujo, se
  corrigió y se añadió una regresión. Lección: probar también los formatos que escribe un humano.
- IA (`ia.md`): Claude Code (spec, plan, tareas, auditoría y Validate) y Codex (implementación). El humano aprobó cada paso y
  `ia.md` §4 recoge 25 errores reales de la IA y su corrección. Estimación del propietario: **2 a 3 semanas ahorradas**, sobre
  todo en el diseño UX y el testeo.

## 6. Preguntas probables
| Pregunta | Respuesta breve | Evidencia |
|---|---|---|
| ¿Cómo evitas el double booking? | UPDATE condicional en una transacción con el vuelo bloqueado, más restricciones `UNIQUE` | §3; `lock-concurrency` |
| ¿Qué pasa si dos usuarios confirman el mismo asiento? | Solo uno pudo bloquearlo; el otro recibió 409 al bloquear. Y aunque falle la lógica, `UNIQUE(booking_seat.seat_id)` impide el segundo boleto | `confirm-concurrency` |
| ¿Por qué no `SERIALIZABLE`? | Obligaría a reintentar por fallos de serialización; el bloqueo explícito del vuelo ya serializa | §3.1 |
| ¿Por qué no Redis para los bloqueos? | Sería un segundo estado; PostgreSQL ya da atomicidad y el TTL se resuelve con `expires_at` | §2 |
| ¿Qué pasa si el proceso cae entre el commit y la emisión? | La BD es correcta; los clientes se corrigen por hueco de `seatVersion` o al reconectar | §4, §8; D-65 |
| ¿Por qué no un outbox? | Por plazo y simplicidad; la resincronización por versión cubre la pérdida de eventos | ADR-08 |
| ¿Cómo escalaría a varias instancias? | Propuesta no implementada: adaptador de Socket.IO para varias instancias (p. ej., Redis) y barrido con lock consultivo; la BD ya garantiza la corrección | §8 |
| ¿Serializar por vuelo no limita la concurrencia? | Las transacciones son cortas; alternativa documentada: bloquear solo los asientos ordenados por id | §8 |
| ¿Cómo expira un bloqueo si nadie hace nada? | Barrido periódico y al arrancar; además, comprobación perezosa | §3.5; `expiration` |
| ¿Por qué el contador no decide la expiración? | El servidor es la única autoridad: el cliente muestra el tiempo con `expiresAt` y `serverTime` (corrige el desfase de su reloj); al llegar a 0 muestra «Expirando…» y espera `selection.ended` | D-66; `selection-timing` |
| ¿Por qué REST + WebSocket y no todo por socket? | Semántica de errores HTTP, pruebas simples; el socket solo empuja cambios | ADR-02 |
| ¿Cómo se autentica el socket? | JWT opcional en el handshake; el dashboard exige token | §4 |
| ¿Por qué no hay lint? | Scaffold manual sin red; desviación aceptada (D-63). Compensado con TypeScript `strict` y 90 pruebas | D-63 |
| ¿Por qué no `packages/shared`? | Dos proyectos independientes por simplicidad; los contratos están versionados en `specs/` | R1 |
| ¿Cuánto tarda en detectarse una desconexión? | ~45 s (heartbeat de Socket.IO); la reconexión resincroniza en ~1 s | VAL-3 D8 |
