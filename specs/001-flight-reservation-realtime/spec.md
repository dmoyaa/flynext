# Feature Specification: Sistema de Reservas de Vuelos en Tiempo Real (MVP)

**Feature Branch**: `001-flight-reservation-realtime` (directorio de feature; sin rama Git: la extensión git de Spec Kit no está instalada)

**Created**: 2026-12-02

**Status**: Draft

**Input**: PDF "Prueba Técnica - Sistema de Reservas de Vuelos en Tiempo Real" (`docs/source/`), las cuatro historias de usuario originales y las decisiones D-01 a D-35 (`docs/decisions/decision-log.md`).

> **Convenciones**
> - Referencias al PDF: `[PDF p.N §X]`. Referencias a decisiones: `[D-NN]`.
> - Clasificación de cada requerimiento:
>   - `EXP`: explícito en el PDF.
>   - `DER`: derivado de un requerimiento del PDF.
>   - `DEC`: decisión aprobada por el propietario.
>   - `PRO`: propuesta aprobada.
> - Las referencias Jira corresponden al proyecto FLYN (ver `docs/jira-mapping.md`).

## Visión y objetivos

Una aerolínea necesita que sus usuarios busquen vuelos, vean mapas de asientos en tiempo real, bloqueen asientos temporalmente y confirmen el pasaje. El objetivo es que todos los usuarios conectados vean cada cambio sin recargar y que nunca se produzca una doble reserva (double booking). [PDF p.1 §2]

Objetivos:

1. Prototipo funcional de punta a punta: búsqueda, bloqueo, confirmación y dashboard.
2. Cero doble reservas ante solicitudes concurrentes.
3. Propagación en tiempo real de cada cambio de estado.
4. Entrega reproducible y documentada. [PDF p.2–3 §5–§6]

## Actores

| Actor | Descripción | Origen |
|---|---|---|
| Visitante | Usuario no autenticado. Busca vuelos y ve resultados. | EXP (HU-1) + DEC [D-19] |
| Cliente | Usuario autenticado con rol cliente. Bloquea, libera y confirma asientos, y ve el dashboard. | EXP (HU-2, HU-3) + DEC [D-18, D-20] |
| Administrador | Usuario autenticado con rol administrador. Cambia el estado de los vuelos y ve el dashboard. No compra. | EXP (HU-4) + DEC [D-14, D-21] |
| Sistema | Hace expirar los bloqueos y difunde los cambios de estado. | DER |

## User Scenarios & Testing *(mandatory)*

### User Story 1 — HU-02 Selección y bloqueo temporal de asientos (Priority: P1)

Como cliente, quiero seleccionar uno o varios asientos en el mapa interactivo de la aeronave para reservarlos temporalmente mientras completo mis datos de pago. Al bloquear un asiento, los demás usuarios activos ven al instante que está bloqueado. [PDF p.1 HU-2]

**Why this priority**: concentra el reto principal del PDF, que es la concurrencia y la prevención de la doble reserva en tiempo real.

**Independent Test**: dos clientes autenticados en navegadores distintos abren el mismo vuelo. Uno bloquea un asiento y el otro lo ve bloqueado sin recargar. Si ambos intentan bloquear el mismo asiento a la vez, solo uno lo consigue.

**Acceptance Scenarios**:

1. **AC-001** — **Given** dos clientes visualizan el mapa del mismo vuelo, **When** ambos lo cargan, **Then** ven el mismo estado vigente de todos los asientos. *(Escenario 1 · EXP)*
2. **AC-002** — **Given** un asiento disponible, **When** el cliente A lo selecciona, **Then** queda bloqueado para A y el cliente B lo ve bloqueado sin recargar. *(Escenario 2 · EXP)*
3. **AC-003** — **Given** un asiento disponible, **When** los clientes A y B intentan bloquearlo simultáneamente, **Then** exactamente uno obtiene el bloqueo, el otro recibe un rechazo explícito y ambos ven el mismo resultado final. *(Escenario 3 · DER)*
4. **AC-004** — **Given** el cliente A tiene asientos bloqueados, **When** vence el tiempo límite de su selección, **Then** todos los asientos de la selección vuelven a estar disponibles y todos los clientes y el dashboard lo ven sin recargar. *(Escenarios 4 y 5 · EXP/DER · [D-23])*
5. **AC-005** — **Given** el cliente A tiene asientos bloqueados, **When** libera uno o toda su selección, **Then** esos asientos vuelven a estar disponibles para todos en tiempo real. *(PRO aprobada · [D-28])*
6. **AC-006** — **Given** un asiento bloqueado por B u ocupado, **When** A intenta seleccionarlo, **Then** la acción se rechaza con un mensaje claro y el estado no cambia. *(Escenario 9 · DER)*
7. **AC-007** — **Given** el cliente A ya tiene en su selección el máximo configurado de asientos, **When** intenta bloquear otro, **Then** se rechaza indicando el límite. *([D-22])*
8. **AC-008** — **Given** un visitante no autenticado, **When** intenta seleccionar un asiento, **Then** se le pide iniciar sesión y no se crea ningún bloqueo. *([D-19])*
9. **AC-009** — **Given** el mapa de un vuelo, **When** el cliente A tiene asientos bloqueados, **Then** A los distingue de los bloqueados por otros clientes sin depender solo del color. *([D-33], Constitución IX)*
10. **AC-010** — **Given** un vuelo cancelado, **When** un cliente intenta bloquear un asiento, **Then** se rechaza. *([D-27])*

---

### User Story 2 — HU-03 Confirmación y procesamiento de la reserva (Priority: P1)

Como cliente, quiero confirmar la compra de mi selección con datos de pago ficticios para obtener el boleto con mi código de reserva único. Al confirmarse, los asientos pasan a estar Ocupados/Reservados de forma permanente y su selección queda deshabilitada para todos los clientes en tiempo real. [PDF p.2 HU-3]

**Why this priority**: cierra el flujo de compra y es donde una doble confirmación sería irreversible.

**Independent Test**: un cliente con asientos bloqueados confirma con datos ficticios válidos y recibe un código único. Un segundo cliente ve esos asientos ocupados sin recargar.

**Acceptance Scenarios**:

1. **AC-011** — **Given** el cliente A tiene una selección vigente, **When** confirma con un nombre de pasajero por asiento y datos de tarjeta ficticios válidos, **Then** se crea una reserva con un código único, todos los asientos pasan a Ocupado y se muestra el boleto en pantalla (código, vuelo, asientos, pasajeros, importe). *(Escenario 6 · EXP · [D-30, D-31, D-32])*
2. **AC-012** — **Given** una confirmación exitosa, **When** se completa, **Then** todos los clientes conectados y el dashboard ven esos asientos como ocupados y no seleccionables, sin recargar. *(EXP)*
3. **AC-013** — **Given** que el bloqueo de A expiró, **When** A intenta confirmar, **Then** la confirmación se rechaza entera, no se crea ninguna reserva y se informa del motivo. *(Escenario 7 · DER · [D-24])*
4. **AC-014** — **Given** una selección vigente, **When** llegan dos solicitudes de confirmación simultáneas (doble clic o dos pestañas del mismo usuario), **Then** se crea exactamente una reserva con un único código. *(Escenario 8 · DER)*
5. **AC-015** — **Given** datos de tarjeta con formato inválido, **When** A confirma, **Then** se rechaza con mensajes por campo y los asientos siguen bloqueados para A hasta su expiración. *([D-30])*
6. **AC-016** — **Given** el número de tarjeta de prueba designado para simular un rechazo, **When** A confirma, **Then** el pago se rechaza, no se crea ninguna reserva y la selección sigue vigente hasta su expiración. *([D-30])*
7. **AC-017** — **Given** que el cliente B intenta confirmar asientos bloqueados por A, **When** envía la confirmación, **Then** se rechaza: solo el dueño del bloqueo puede confirmar. *(DER · [D-15])*
8. **AC-018** — **Given** que la confirmación y la expiración ocurren en el mismo instante límite, **When** el servidor las procesa, **Then** el resultado es uno solo, coherente para todos: o reserva completa o liberación completa. *(DER)*
9. **AC-019** — **Given** que el vuelo fue cancelado mientras A tenía una selección, **When** A intenta confirmar, **Then** se rechaza. *([D-27])*

---

### User Story 3 — HU-01 Búsqueda y filtro de vuelos (Priority: P2)

Como usuario del sistema, quiero buscar vuelos por origen, destino y fecha para ver los vuelos disponibles con sus tarifas y horarios. Si el estado de un vuelo cambia (cancelado, retrasado o agotado), la lista de resultados se actualiza sin recargar. [PDF p.1 HU-1]

**Why this priority**: es la puerta de entrada al flujo, pero su riesgo técnico es menor que el de HU-02 y HU-03.

**Independent Test**: un visitante busca una ruta y fecha con vuelos semilla y ve tarifa, horarios y estado. Cuando el administrador cancela uno, el resultado cambia sin recargar.

**Acceptance Scenarios**:

1. **AC-020** — **Given** vuelos existentes para un origen, destino y fecha, **When** un visitante busca con esos tres criterios, **Then** ve la lista con horarios de salida y llegada, tarifa y estado de cada vuelo. *(EXP · [D-29, D-32])*
2. **AC-021** — **Given** criterios sin vuelos coincidentes, **When** se busca, **Then** se muestra un estado vacío explicativo. *(DER, Constitución IX)*
3. **AC-022** — **Given** un usuario viendo resultados, **When** el administrador cambia el estado de un vuelo listado a Cancelado o Retrasado, **Then** el resultado refleja el nuevo estado sin recargar. *(Escenario 13 · EXP · [D-14])*
4. **AC-023** — **Given** un usuario viendo resultados, **When** un vuelo queda sin asientos disponibles, **Then** pasa a mostrarse como Agotado sin recargar, y vuelve a estar disponible si se libera algún asiento. *(EXP · [D-17])*
5. **AC-024** — **Given** el administrador autenticado, **When** cambia el estado de un vuelo, **Then** el cambio se aplica y se difunde. **Given** un usuario sin rol administrador, **When** intenta la misma acción, **Then** se rechaza. *([D-14, D-18, D-21])*
6. **AC-025** — **Given** el administrador cancela un vuelo con selecciones vigentes, **When** se aplica, **Then** esos bloqueos se liberan, los clientes afectados son notificados y no se permiten nuevos bloqueos. Las reservas confirmadas se mantienen. *([D-27])*

---

### User Story 4 — HU-04 Dashboard / Vista de estado del vuelo (Priority: P2)

Como administrador o usuario espectador, quiero ver métricas en tiempo real de la ocupación de un vuelo (asientos disponibles, bloqueados y ocupados) para monitorear su demanda en vivo. El dashboard reacciona al instante a cada bloqueo, liberación por expiración o reserva confirmada. [PDF p.2 HU-4]

**Why this priority**: hace visible la consistencia del sistema y depende de los eventos de HU-02 y HU-03.

**Independent Test**: con el dashboard abierto y un cliente operando en otro navegador, cada bloqueo, liberación y confirmación cambia los contadores sin recargar.

**Acceptance Scenarios**:

1. **AC-026** — **Given** un vuelo con asientos en distintos estados, **When** un cliente autenticado o el administrador abre su dashboard, **Then** ve los conteos de disponibles, bloqueados y ocupados, que suman el total de asientos. *(EXP · [D-20])*
2. **AC-027** — **Given** el dashboard abierto, **When** ocurre un bloqueo, una liberación (voluntaria o por expiración) o una confirmación, **Then** los contadores se actualizan sin recargar. *(Escenario 12 · EXP)*
3. **AC-028** — **Given** el dashboard y el mapa del mismo vuelo abiertos, **When** se estabiliza un cambio, **Then** ambos muestran los mismos conteos. *(DER)*
4. **AC-029** — **Given** un visitante no autenticado, **When** intenta abrir el dashboard, **Then** se le pide iniciar sesión. *([D-20])*

---

### Escenarios transversales de conexión

1. **AC-030** — **Given** cambios de estado ocurridos antes de que un cliente se conecte, **When** el cliente abre el vuelo, **Then** ve el estado vigente. *(Escenario 10 · DER)*
2. **AC-031** — **Given** un cliente con selección vigente que pierde la conexión, **When** se reconecta antes de que expire, **Then** recupera el estado vigente del vuelo y su selección. Mientras estuvo desconectado su bloqueo se mantuvo. *(Escenario 11 · DER · [D-26])*
3. **AC-032** — **Given** un cliente desconectado, **When** la conexión de tiempo real se interrumpe, **Then** la interfaz indica la desconexión y no permite acciones que dependan de un estado no confirmado. *(Constitución III/IX)*

### Edge Cases

- Varios clientes compiten por distintos asientos de una misma fila: cada asiento se resuelve de forma independiente y sin pérdidas.
- Un cliente intenta seleccionar un asiento que otro acaba de liberar en ese instante: gana la primera solicitud que procesa el servidor.
- Un bloqueo expira mientras el cliente está rellenando el formulario de pago: la confirmación se rechaza entera (AC-013).
- El vuelo queda agotado solo por bloqueos y luego uno expira: vuelve a mostrarse disponible (AC-023).
- El administrador cambia un vuelo a Retrasado: solo cambia la información mostrada; la selección y la compra siguen permitidas.
- El servidor se reinicia con bloqueos vigentes: al volver, ningún bloqueo vencido sigue reteniendo asientos y ningún asiento confirmado se pierde.
- Llegan solicitudes con datos manipulados por el cliente (identificadores ajenos, más asientos que el límite): el servidor las rechaza.

## Requirements *(mandatory)*

### Functional Requirements

**Acceso y roles**
- **FR-001**: El sistema MUST permitir iniciar y cerrar sesión con cuentas semilla de rol cliente o administrador. No hay registro ni recuperación de contraseña. *(DEC [D-18])*
- **FR-002**: El sistema MUST permitir la búsqueda sin autenticación y MUST exigir autenticación de cliente para bloquear, liberar y confirmar asientos. *(DEC [D-19])*
- **FR-003**: El sistema MUST restringir el cambio de estado de vuelos al rol administrador e impedir que ese rol compre. *(DEC [D-14, D-21])*

**Búsqueda (HU-01)**
- **FR-004**: Los usuarios MUST poder buscar vuelos por origen, destino y fecha. *(EXP [PDF p.1 HU-1] · [D-29])*
- **FR-005**: El sistema MUST mostrar por vuelo los horarios, la tarifa por asiento y el estado (Programado, Retrasado, Cancelado, Agotado). *(EXP; "Programado" es DER)*
- **FR-006**: El sistema MUST actualizar los resultados visibles cuando cambia el estado de un vuelo, sin recarga manual. *(EXP)*
- **FR-007**: El sistema MUST marcar un vuelo como Agotado cuando no le quedan asientos disponibles, y revertirlo cuando vuelva a haberlos. *(DEC [D-17])*
- **FR-008**: El administrador MUST poder cambiar el estado de un vuelo a Programado, Retrasado o Cancelado. *(DEC [D-14])*

**Selección y bloqueo (HU-02)**
- **FR-009**: El sistema MUST mostrar el mapa interactivo de asientos de la aeronave de cada vuelo, con el estado de cada asiento. *(EXP [PDF p.1 HU-2, p.4 §7])*
- **FR-010**: Un cliente MUST poder bloquear temporalmente uno o varios asientos disponibles, hasta un máximo configurable (4 por defecto). *(EXP + DEC [D-16, D-22])*
- **FR-011**: El sistema MUST garantizar que cada asiento tenga como máximo un bloqueo vigente. Ante solicitudes concurrentes, exactamente una tiene éxito y las demás se rechazan explícitamente. *(DER [PDF p.1 §2])*
- **FR-012**: Cada selección MUST tener un único tiempo límite, configurable y de 5 minutos por defecto, que empieza con el primer asiento bloqueado. Al vencer, todos sus asientos se liberan juntos. *(EXP límite + DEC [D-23, D-25])*
- **FR-013**: Un cliente MUST poder liberar asientos de su selección, o toda la selección, antes de que expire. *(PRO [D-28])*
- **FR-014**: El sistema MUST rechazar la selección de asientos bloqueados por otro cliente u ocupados. *(DER)*
- **FR-015**: El mapa MUST distinguir los asientos bloqueados por el propio cliente de los bloqueados por otros. El panel de selección y el checkout muestran el tiempo restante de la selección, calculado con la hora del servidor; el servidor sigue siendo la única autoridad sobre la expiración. *(DEC [D-33]; [D-66], que reemplaza la exclusión de la cuenta regresiva)*
- **FR-016**: Los bloqueos MUST pertenecer al usuario autenticado y mantenerse ante desconexiones hasta su expiración. *(DEC [D-15, D-26])*

**Confirmación (HU-03)**
- **FR-017**: El cliente MUST poder confirmar su selección indicando un nombre de pasajero por asiento y datos de tarjeta ficticios. *(EXP [PDF p.2 HU-3] + DEC [D-30])*
- **FR-018**: El sistema MUST validar el formato de los datos de pago, simular un rechazo con un número de prueba designado y nunca procesar pagos reales ni almacenar el número completo de la tarjeta. *(EXP "ficticios" + DEC [D-30] · Constitución VIII)*
- **FR-019**: La confirmación MUST ser atómica: o se confirman todos los asientos de la selección o ninguno. *(DEC [D-24] · Constitución II)*
- **FR-020**: Solo el dueño de una selección vigente MUST poder confirmarla. Una selección expirada, liberada o de un vuelo cancelado MUST rechazarse. *(DER · [D-27])*
- **FR-021**: Cada reserva confirmada MUST recibir un código único y MUST NOT poder generarse más de una reserva por la misma selección. *(EXP + DER)*
- **FR-022**: Tras confirmar, los asientos MUST pasar a Ocupado de forma permanente. *(EXP)*
- **FR-023**: El sistema MUST mostrar un boleto en pantalla con el código, el vuelo, los asientos, los pasajeros y el importe total (tarifa × número de asientos). *(EXP + DEC [D-31, D-32])*

**Dashboard (HU-04)**
- **FR-024**: Los clientes autenticados y el administrador MUST poder ver, por vuelo, los conteos de asientos disponibles, bloqueados y ocupados. *(EXP + DEC [D-20])*
- **FR-025**: Los conteos del dashboard MUST ser consistentes con el mapa de asientos y sumar el total de asientos del vuelo. *(DER)*

**Tiempo real (transversal)**
- **FR-026**: El sistema MUST difundir sin recarga manual, a los clientes afectados y al dashboard, cada bloqueo, liberación (voluntaria, por expiración o por cancelación), confirmación y cambio de estado de vuelo. *(EXP [PDF p.1–2 HU-1..4])*
- **FR-027**: Un cliente que se conecta o reconecta MUST recibir el estado vigente antes de depender de cambios incrementales. *(DER)*
- **FR-028**: Los eventos difundidos MUST reflejar solo estados ya confirmados por el servidor. *(Constitución III/IV)*
- **FR-029**: La interfaz MUST indicar la pérdida y la recuperación de la conexión de tiempo real. *(DER, Constitución IX)*

**Datos iniciales**
- **FR-030**: El sistema MUST incluir datos semilla de vuelos con su aeronave, mapa de asientos y tarifa, y de usuarios cliente y administrador. *(DER · el contenido concreto se define en Plan [D-35])*

### Non-Functional Requirements

- **NFR-001**: Tiempo real, entendido como que todo cliente afectado ve el cambio sin recargar una vez confirmado por el servidor. No se establecen métricas numéricas. *(EXP + DEC [D-34])*
- **NFR-002**: El mecanismo de tiempo real es libre: WebSockets, SSE o polling eficiente. Se elige en Plan. *(EXP [PDF p.2 §4])*
- **NFR-003**: Las reglas críticas (disponibilidad, propiedad, expiración, confirmación, unicidad del código) se garantizan en el servidor. *(Constitución IV)*
- **NFR-004**: El backend compila y se ejecuta sin errores en consola, con código limpio, manejo de errores explícito y separación de responsabilidades. *(EXP [PDF p.4 §7])*
- **NFR-005**: El sistema se ejecuta en local siguiendo únicamente el README. *(EXP [PDF p.3 §5])*
- **NFR-006**: Objetivo de accesibilidad WCAG 2.2 AA: los estados no se comunican solo por color, hay navegación por teclado y foco visible. *(DEC [D-13])*
- **NFR-007**: Pruebas automatizadas obligatorias de concurrencia, expiración y propagación en tiempo real entre dos clientes. *(Constitución VII)*
- **NFR-008**: Las credenciales semilla y los secretos de configuración no se versionan con valores reales sensibles. *(Constitución VIII)*

### Reglas de negocio

- **BR-001**: Un asiento nunca tiene más de una reserva confirmada. *(EXP)*
- **BR-002**: Un asiento tiene como máximo un bloqueo vigente. *(DER)*
- **BR-003**: Solo el dueño de una selección vigente la confirma. *(DER)*
- **BR-004**: No existe la transición directa Disponible → Ocupado; es obligatorio bloquear antes de confirmar. *(DER)*
- **BR-005**: Una reserva confirmada es permanente. Cancelarla o reembolsarla queda fuera de alcance. *(EXP)*
- **BR-006**: El código de reserva es único en todo el sistema. *(EXP)*
- **BR-007**: El pago es siempre simulado. *(EXP)*
- **BR-008**: Una selección tiene como máximo N asientos (configurable, 4 por defecto) de un mismo vuelo. *(DEC [D-22])*

### Modelo funcional de estados

**Asiento (por vuelo)**

```mermaid
stateDiagram-v2
    [*] --> Disponible
    Disponible --> Bloqueado: cliente bloquea (un solo ganador)
    Bloqueado --> Disponible: expira la selección
    Bloqueado --> Disponible: el dueño libera
    Bloqueado --> Disponible: el administrador cancela el vuelo
    Bloqueado --> Ocupado: el dueño confirma con la selección vigente (todo o nada)
    Ocupado --> [*]
```

Transiciones prohibidas:

- Disponible → Ocupado.
- Bloqueado por A → Bloqueado por B.
- Bloqueado → Ocupado si la selección ha expirado, si quien confirma no es su dueño o si el vuelo está cancelado.
- Cualquier transición que salga de Ocupado.

**Vuelo**

- Estados: Programado, Retrasado y Cancelado, que fija el administrador.
- Agotado se deriva de la ocupación: 0 asientos disponibles.
- Cancelado es un estado final para la selección: libera los bloqueos y conserva las reservas.

**Invariantes**

- Disponibles + Bloqueados + Ocupados = total de asientos del vuelo.
- Cada asiento tiene ≤ 1 bloqueo vigente y ≤ 1 reserva.
- Los códigos de reserva son únicos.
- El dashboard y el mapa coinciden para el mismo estado confirmado.

### Key Entities

- **Usuario**: cuenta semilla con rol cliente o administrador.
- **Vuelo**: origen, destino, fecha y horarios de salida y llegada, tarifa por asiento, estado y aeronave asociada.
- **Aeronave / configuración de asientos**: disposición de filas y asientos que define el mapa.
- **Asiento de vuelo**: un asiento concreto en un vuelo concreto, con su estado (Disponible, Bloqueado u Ocupado).
- **Selección (bloqueo)**: conjunto de 1 a N asientos de un vuelo que pertenece a un cliente, con un único instante de expiración.
- **Reserva**: selección confirmada, con código único, cliente, vuelo, asientos, pasajeros e importe total.
- **Pasajero**: nombre asociado a cada asiento de una reserva.
- **Pago simulado**: resultado (aprobado o rechazado) e identificación no sensible de la tarjeta. No se guarda el número completo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

Son criterios binarios y verificables, sin métricas de rendimiento inventadas [D-34].

- **SC-001**: En una prueba automatizada con múltiples solicitudes simultáneas de bloqueo sobre el mismo asiento, exactamente una tiene éxito. Resultado esperado: 0 doble bloqueos.
- **SC-002**: En una prueba automatizada con confirmaciones simultáneas de la misma selección, se crea exactamente una reserva. Resultado esperado: 0 doble reservas.
- **SC-003**: Una prueba automatizada demuestra que una selección expira, que sus asientos vuelven a estar disponibles y que su confirmación posterior se rechaza.
- **SC-004**: Con dos navegadores o pestañas de clientes distintos abiertos, cada bloqueo, liberación, expiración y confirmación de uno es visible en el otro sin recargar. *(Checklist PDF p.4)*
- **SC-005**: El dashboard refleja cada transición de los escenarios anteriores, y sus conteos coinciden con el mapa y suman el total de asientos.
- **SC-006**: Un cambio de estado de un vuelo hecho por el administrador aparece en los resultados de búsqueda abiertos sin recargar.
- **SC-007**: Un evaluador ejecuta el sistema en local siguiendo solo el README y completa el flujo: búsqueda → login → bloqueo → confirmación → boleto.
- **SC-008**: Los 8 ítems del checklist del PDF (p.4 §7) se cumplen con evidencia.
- **SC-009**: Los 32 criterios de aceptación (AC-001 a AC-032) se verifican con evidencia reproducible.

## Assumptions

- Los vuelos, aeronaves, tarifas y usuarios provienen de datos semilla. No existe gestión CRUD de vuelos. Su contenido está definido en `research.md` R10 [D-35].
- La búsqueda por fecha y la presentación de horarios usan una sola zona horaria, `America/Bogota`; los instantes se almacenan en UTC. *(DEC [D-45])*
- Una sola moneda para todas las tarifas: COP, importes enteros sin decimales. *(DEC [D-46])*
- El reloj del servidor es la única referencia para la expiración. *(DER, Constitución IV)*
- Los valores configurables (duración del bloqueo, máximo de asientos) pueden reducirse en pruebas y demostraciones.

## Out of Scope

- Pasarela de pagos real y almacenamiento de datos reales de tarjetas.
- Registro de usuarios, recuperación de contraseña y gestión de cuentas.
- CRUD de vuelos y aeronaves.
- Cancelación, cambio o reembolso de reservas confirmadas.
- Notificaciones por correo y descarga del boleto en PDF [D-31].
- Filtros adicionales a origen, destino y fecha [D-29].
- Cuenta regresiva del bloqueo [D-28].
- Vuelos con escalas, precios dinámicos y tarifas por clase [D-32].
- Historias adicionales a HU-01..HU-04.

## Dependencias, restricciones y riesgos

- **Restricciones**:
  - Un día de desarrollo y 30 minutos de sustentación.
  - Entregables: `README.md`, `docs/ia.md` y `docs/architecture.md` [PDF p.3 §5–§6].
- **Dependencias abiertas para Plan**:
  - Runtime de Node [D-02].
  - Docker no disponible [D-03].
  - Autenticación de Codex [D-07].
  - Datos semilla [D-35].
- **Riesgos**:
  - (1) Corrección de la concurrencia y de la atomicidad de varios asientos.
  - (2) Expiración fiable ante reinicios.
  - (3) Margen de tiempo tras el alcance añadido (login con roles, varios asientos).
  - (4) Reproducibilidad del entorno.

## Trazabilidad

| Historia PDF | User Story | FR | AC | Jira |
|---|---|---|---|---|
| HU-1 [p.1] | US3 (P2) | FR-004..008 | AC-020..025 | FLYN-3 |
| HU-2 [p.1] | US1 (P1) | FR-009..016 | AC-001..010 | FLYN-4 |
| HU-3 [p.2] | US2 (P1) | FR-017..023 | AC-011..019 | FLYN-5 |
| HU-4 [p.2] | US4 (P2) | FR-024..025 | AC-026..029 | FLYN-6 |
| Transversal | — | FR-001..003, FR-026..030 | AC-030..032 | FLYN-1 (épica) |
