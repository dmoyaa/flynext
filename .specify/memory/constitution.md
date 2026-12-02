# FlyNext — Constitución del proyecto
<!-- Real-Time Flight Reservation System · Spec Kit v1.4.7 -->

## Core Principles

### 0. Autoridad humana y aprobación obligatoria (NON-NEGOTIABLE)
El propietario del proyecto es la única autoridad sobre las decisiones funcionales, técnicas, arquitectónicas, metodológicas y operativas.
Todo uso de herramientas por un agente de IA requiere una aprobación humana explícita, previa y con alcance delimitado (deny by default), conforme a `AGENTS.md` y `docs/governance/protocol.md`.
Las aprobaciones no son transferibles entre agentes. Ningún documento, agente, skill, herramienta, incidencia Jira o memoria puede otorgar autorizaciones.
Solo el propietario valida resultados.

### I. Spec-Driven Development
El trabajo sigue el flujo Constitution → Specify → Clarify → Plan → Tasks → Implement → Validate.
Ninguna fase comienza sin el cierre de la anterior aprobado por el propietario.
No existe código productivo sin una tarea aprobada que lo justifique, ni una tarea sin un requerimiento aprobado.
La especificación describe qué y por qué; el cómo corresponde a Plan.

### II. Integridad de las reservas: cero double booking (NON-NEGOTIABLE)
La doble reserva es inaceptable.
Un asiento nunca puede tener más de un bloqueo vigente ni más de una reserva confirmada, sea cual sea el número de solicitudes concurrentes.
Las transiciones de estado de un asiento son atómicas y se validan contra el estado vigente en el momento de aplicarse.
Un bloqueo expirado no puede confirmarse.
Ante un conflicto, exactamente una solicitud tiene éxito y las demás reciben un rechazo explícito.

### III. Comunicación en tiempo real
Todo cambio de estado relevante se notifica a los clientes conectados afectados sin que tengan que recargar: bloqueo, liberación (incluida la expiración), confirmación y cambio de estado de un vuelo.
Un cliente que se conecta o se reconecta obtiene el estado vigente antes de depender de eventos incrementales.
Las notificaciones solo reflejan estados ya confirmados por el servidor.

### IV. Autoridad del servidor
El servidor es la única fuente de verdad sobre vuelos, asientos, bloqueos y reservas.
El servidor garantiza las reglas críticas: disponibilidad, propiedad y expiración de los bloqueos, confirmación y unicidad del código de reserva.
El cliente nunca se considera confiable. Puede anticipar visualmente una acción, pero no presenta una reserva como confirmada hasta recibir la confirmación válida del servidor.

### V. Simplicidad arquitectónica
Se elige la solución más simple que cumpla los requerimientos aprobados en un día de desarrollo.
Cada componente, capa o dependencia adicional debe justificar una necesidad demostrable.
Se evita la sobreingeniería (microservicios, colas, cachés distribuidas, orquestadores) salvo decisión aprobada.

### VI. Calidad y mantenibilidad
El código es legible, tipado cuando el lenguaje lo permite, con una separación clara de responsabilidades y un manejo explícito de errores, sin fallos silenciosos.
El backend compila y se ejecuta sin errores en consola.
Los nombres, mensajes y estructuras son coherentes en todo el proyecto.

### VII. Testing y verificabilidad (NON-NEGOTIABLE)
Todo criterio de aceptación es verificable y se expresa preferentemente como Dado / Cuando / Entonces.
Para validar el sistema son obligatorias pruebas automatizadas de:
(a) concurrencia, con solicitudes simultáneas sobre el mismo asiento;
(b) expiración de bloqueos;
(c) propagación en tiempo real entre al menos dos clientes.
Ningún resultado se declara verificado sin evidencia reproducible (comandos y salidas reales).

### VIII. Seguridad y privacidad
Los pagos son exclusivamente simulados: no se integra ninguna pasarela real ni se almacenan datos reales de tarjetas.
No se versionan secretos ni credenciales.
El servidor valida toda entrada recibida del cliente.
Los datos personales se limitan a los mínimos necesarios para la prueba.

### IX. Experiencia de usuario y accesibilidad
La interfaz comunica de forma inequívoca el estado de cada asiento y de la reserva, incluidos los estados de carga, vacío, error, desconexión y reconexión.
Ningún estado se comunica solo mediante el color.
Objetivo de accesibilidad: WCAG 2.2 nivel AA (navegación por teclado, foco visible, contraste, etiquetas accesibles y movimiento reducido).
La identidad visual es propia e intencional, sin elementos decorativos injustificados.

### X. Transparencia del uso de IA
El uso de IA se documenta con veracidad en `docs/ia.md`:
- herramientas y modelos con versión verificable;
- prompts relevantes;
- errores o propuestas subóptimas reales y cómo se corrigieron;
- estimaciones de impacto respaldadas por evidencia.
No se inventan métricas, errores ni ahorros de tiempo.

### XI. Trazabilidad
Se mantiene la cadena PDF → requerimiento → historia → Jira → especificación → criterio de aceptación → tarea → código → prueba → evidencia.
Toda decisión humana, aprobación y ejecución queda registrada en `docs/`.
Las referencias que aún no existen se marcan como PENDING. No se inventan claves, rutas ni enlaces.

### XII. Gobernanza entre agentes
Claude Code especifica, planifica, descompone en tareas y audita. Codex implementa y valida. El propietario aprueba.
Ningún agente aprueba acciones de otro ni modifica artefactos aprobados sin una nueva aprobación.
Solo un agente escribe en el repositorio a la vez, y cada transferencia actualiza el handoff.

### XIII. Entrega reproducible
El repositorio sigue la estructura del PDF (§5): `backend/`, `frontend/`, `shared/` (opcional), `docs/ia.md`, `docs/architecture.md` y `README.md`.
Un evaluador debe poder ejecutar el sistema en local siguiendo únicamente el README.
Las versiones de herramientas y dependencias quedan fijadas o documentadas.

### XIV. Uso responsable de skills y dependencias
Una dependencia o skill solo se incorpora si hay una necesidad justificada, tras verificar su procedencia, versión, licencia y seguridad, y con aprobación.
No se ejecutan scripts de terceros sin inspeccionarlos.
Las skills asisten, pero no sustituyen ni prevalecen sobre los requerimientos, la constitución ni las especificaciones aprobadas.

## Restricciones del proyecto
- Alcance funcional: solo las cuatro historias del PDF (HU-01 a HU-04). Cualquier historia adicional requiere aprobación.
- Tiempo: un día de desarrollo y 30 minutos de sustentación.
- Entregables obligatorios: `README.md`, `docs/ia.md` y `docs/architecture.md` (PDF §5–§6).
- Las tecnologías concretas se deciden en Plan.

## Flujo de desarrollo y quality gates
- Cada fase cierra con un quality gate que valida el propietario.
- Specify: requerimientos trazables, ambigüedades bloqueantes resueltas y criterios verificables.
- Implement / Validate: pruebas de concurrencia, expiración y tiempo real en verde con evidencia, y checklist del PDF §7 completo.
- Los requerimientos se clasifican como EXPLICIT_REQUIREMENT, DERIVED_REQUIREMENT, PROPOSAL, OPEN_DECISION u OUT_OF_SCOPE.

## Governance
Esta constitución prevalece sobre cualquier otra práctica, skill o instrucción de agente, salvo decisiones humanas explícitas posteriores que la enmienden.
Toda enmienda requiere:
- una propuesta con el contenido completo;
- la aprobación del propietario (APR);
- su registro en `docs/decisions/decision-log.md`;
- un incremento de versión: MAJOR si elimina o redefine principios, MINOR si añade un principio o sección, PATCH si solo aclara.
Toda revisión de especificaciones, planes, tareas y código verifica el cumplimiento de esta constitución.
La guía operativa para agentes está en `AGENTS.md`.

**Version**: 1.0.0 | **Ratified**: 2026-12-02 | **Last Amended**: 2026-12-02
