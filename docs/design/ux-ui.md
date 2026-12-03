# Dirección UX/UI — FlyNext

> PL-6 (APR-027). Redacción directa a partir de los criterios `<ux_ui>` del master prompt, la spec VERIFIED y la Constitución IX. Objetivo de accesibilidad: **WCAG 2.2 AA** (D-13, NFR-006).
> Clasificación: **[REQ]** exigido por la spec · **[DER]** derivado · **[PRO]** propuesta de esta APR.
> Impeccable no se ha usado aquí; se usará en Implement y Validate (`critique`/`audit`) con su propia APR.

## 1. Principios
1. **El servidor manda** [REQ]: la UI nunca muestra un asiento como bloqueado u ocupado, ni una reserva como confirmada, antes de la respuesta OK del servidor. Mientras espera, solo se ve un estado "procesando" en el elemento afectado; nada de actualizaciones optimistas.
2. **Estado antes que decoración** [PRO]: cada pantalla responde primero a "¿qué está disponible ahora?".
3. **Nunca solo color** [REQ]: todo estado combina al menos dos de estos elementos: forma o patrón, icono y texto.
4. **Sobria y propia** [PRO]: estética de tablero de salidas y tarjeta de embarque. Sin gradientes, glassmorphism, sombras decorativas ni ilustraciones genéricas.

## 2. Identidad visual [PRO]

### 2.1 Color (tokens)
| Token | Valor | Uso |
|---|---|---|
| `--color-bg` | `#F7F5F0` | Fondo de la app (papel cálido) |
| `--color-surface` | `#FFFFFF` | Tarjetas, paneles, asiento disponible |
| `--color-ink` | `#14202B` | Texto principal |
| `--color-muted` | `#4A5560` | Texto secundario |
| `--color-border` | `#6B7580` | Bordes de controles y asientos |
| `--color-primary` | `#0B5D6B` | Acción principal, asiento propio |
| `--color-on-primary` | `#FFFFFF` | Texto sobre primario |
| `--color-locked` | `#E4E1DA` | Relleno del asiento bloqueado por otro y fondo de "Agotado" |
| `--color-occupied` | `#3A4450` | Asiento ocupado |
| `--color-focus` | `#B34700` | Anillo de foco |
| `--color-ok` / `--color-ok-bg` | `#1F6B3A` / `#E3F1E7` | Programado, éxito |
| `--color-warn` / `--color-warn-bg` | `#8A5300` / `#FBEFD9` | Retrasado, aviso |
| `--color-error` / `--color-error-bg` | `#A32020` / `#FBE3E1` | Cancelado, error |

**Contraste calculado** (fórmula de luminancia relativa de WCAG):

| Par | Ratio | Umbral |
|---|---|---|
| ink sobre bg / surface | 15.16 / 16.52 | 4.5 texto ✔ |
| muted sobre bg / surface | 6.98 / 7.61 | 4.5 ✔ |
| on-primary sobre primary | 7.52 | 4.5 ✔ |
| primary sobre bg (enlaces) | 6.90 | 4.5 ✔ |
| muted sobre locked | 5.83 | 4.5 ✔ |
| blanco sobre occupied | 9.89 | 4.5 ✔ |
| ok / warn / error sobre su fondo | 5.59 / 5.56 / 6.17 | 4.5 ✔ |
| occupied sobre locked (badge Agotado) | 7.58 | 4.5 ✔ |
| border sobre surface / bg | 4.69 / 4.30 | 3.0 no texto ✔ |
| focus sobre bg | 5.05 | 3.0 ✔ |

Restricciones derivadas:
- El relleno `locked` sobre `surface` da **1.31**, así que el asiento bloqueado **siempre** lleva borde `--color-border` y trama, que es lo que lo distingue.
- El foco sobre `primary` da **1.37**, así que el anillo de foco se dibuja con un **offset de 2px** sobre el fondo, nunca pegado al relleno primario.

### 2.2 Tipografía
- **Fuentes del sistema** (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`), para no añadir dependencias.
- **Monoespaciada** (`ui-monospace, "SFMono-Regular", Consolas, monospace`) para códigos de asiento, número de vuelo y código de reserva, como guiño al tablero de salidas.
- Cifras con `font-variant-numeric: tabular-nums` en horarios, tarifas y conteos.
- Escala en rem, sin redimensionar el texto: 0.875 (caption), 1 (body, 16px), 1.25 (h3), 1.5 (h2), 2 (h1). Interlineado de 1.5 en el cuerpo y 1.2 en los títulos.

### 2.3 Espaciado, radios y movimiento
- Espaciado en base 4px: `4, 8, 12, 16, 24, 32, 48`.
- Radios: 4px en controles, 8px en tarjetas. Los asientos tienen 6px arriba y 2px abajo (forma de respaldo).
- Sin sombras: la separación se marca con bordes de 1px.
- Movimiento: solo transiciones de 150ms en el color o el estado de un asiento al llegar un evento. Con `prefers-reduced-motion: reduce` desaparecen todas.

## 3. Navegación y rutas [DER]
| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Búsqueda y resultados | Público |
| `/login` | Login (vuelve a `returnUrl`) | Público |
| `/flights/:id` | Detalle del vuelo y mapa de asientos | Público para verlo; login para seleccionar (AC-008) |
| `/flights/:id/checkout` | Pasajeros y pago | CLIENT con selección activa |
| `/bookings/:code` | Boleto | CLIENT dueño |
| `/flights/:id/dashboard` | Ocupación | CLIENT o ADMIN (AC-029) |
| `/admin` | Lista de vuelos con cambio de estado | ADMIN |

**Cabecera fija:** marca "FlyNext", enlace "Buscar", usuario con su rol y "Salir" (o "Iniciar sesión"), e **indicador de conexión** (§5.5).

## 4. Pantallas (wireframes en texto)

### 4.1 Búsqueda — HU-01 (FR-004 a FR-007, AC-020 a AC-023)
```
┌ FlyNext ─────────────── Buscar ── cliente1 (Cliente) · Salir ── ● En vivo ┐
│ Buscar vuelos                                                              │
│ [Origen ▾ BOG]  ⇄  [Destino ▾ MDE]  [Fecha 2026-12-03]   [ Buscar ]        │
│                                                                            │
│ 3 vuelos · BOG → MDE · jue 3 dic                                           │
│ ┌──────────────────────────────────────────────────────────────────────┐ │
│ │ FN101   06:30 → 07:25   55 min   COP 289.000   [✓ Programado]          │ │
│ │ 24 de 40 asientos disponibles                          [Ver asientos →] │ │
│ ├──────────────────────────────────────────────────────────────────────┤ │
│ │ FN103   12:10 → 13:05   55 min   COP 319.000   [⏱ Retrasado]           │ │
│ ├──────────────────────────────────────────────────────────────────────┤ │
│ │ FN105   18:40 → 19:35   55 min   COP 349.000   [■ Agotado]  (sin acción)│ │
│ └──────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
```
- Origen y destino son `select` con las ciudades de los datos semilla [PRO]. La fecha es un `input type=date`. Los tres campos son obligatorios [REQ].
- Los resultados son una **lista ordenada por salida** con columnas alineadas para compararlos (horario, duración, tarifa, estado). En móvil pasan a tarjetas apiladas.
- **Badge de estado** con icono, texto y color (D-48): ✓ Programado (ok), ⏱ Retrasado (warn), ✕ Cancelado (error), ■ Agotado (locked/occupied). Los vuelos Cancelado o Agotado no tienen acción "Ver asientos": se muestra el motivo.
- **En tiempo real** (`flight.updated`): el badge y el número de disponibles cambian en su sitio. Hay un anuncio `aria-live="polite"` resumido, por ejemplo "FN103 ahora Retrasado". No se reordena la lista.
- **Vacío** (AC-021): "No hay vuelos de BOG a MDE el jue 3 dic. Prueba otra fecha." con la fecha editable al lado.

### 4.2 Login (FR-001)
Formulario con usuario y contraseña, etiquetas visibles y botón "Entrar". Si falla: "Usuario o contraseña incorrectos" (`role=alert`), sin indicar qué campo es. Al entrar, vuelve a `returnUrl`.

### 4.3 Mapa de asientos y selección — HU-02 (FR-009 a FR-016, AC-001 a AC-010)
```
┌ FN101 · BOG → MDE · jue 3 dic 06:30 → 07:25 · COP 289.000/asiento [✓ Programado] ┐
│ Leyenda: [ 3A ] Disponible  [▓✓3B] Tu selección  [░🔒 ] Bloqueado  [■✕ ] Ocupado │
│                                                     ┌ Tu selección (2 de 4) ────┐│
│        A    B       C    D                          │ 3B  [Quitar]              ││
│   1  [1A] [1B]    [░🔒] [1D]                        │ 4C  [Quitar]              ││
│   2  [2A] [■✕]    [■✕] [2D]                         │ Total: COP 578.000        ││
│   3  [3A] [▓✓3B]  [3C] [3D]                         │ Se libera si no confirmas ││
│   4  [4A] [4B]    [▓✓4C][4D]                        │ a tiempo (máx. 5 min).    ││
│   …                                                 │ [ Continuar al pago ]     ││
│                                                     │ [ Liberar todo ]          ││
│                                                     └───────────────────────────┘│
│ Ver ocupación del vuelo →                                                        │
└──────────────────────────────────────────────────────────────────────────────────┘
```
- **Codificación de asientos** [REQ AC-009 + PRO]:

| Estado | Relleno | Borde | Icono | Texto accesible |
|---|---|---|---|---|
| Disponible | surface | border, sólido | — (se ve el código) | "Asiento 3A, disponible" |
| Tu selección | primary | primary, **grueso (2px)** | ✓ | "Asiento 3B, en tu selección. Pulsa para quitar" |
| Bloqueado por otro | locked + **trama diagonal** | border, **discontinuo** | candado | "Asiento 1C, bloqueado por otro cliente" |
| Ocupado | occupied | occupied | ✕ | "Asiento 2B, ocupado" |

- **Interacción:** clic, Enter o Espacio sobre un asiento Disponible → `POST` → al recibir OK pasa a "Tu selección". Sobre uno propio → `DELETE` para quitarlo. Los asientos bloqueados u ocupados no son activables (`aria-disabled="true"`, siguen enfocables para leer su estado).
- **Mientras se espera al servidor:** spinner pequeño dentro del asiento, `aria-busy`, y el asiento no se puede pulsar otra vez. Nunca se pinta como seleccionado antes del OK [REQ, principio 1].
- **Conflicto** (AC-003, AC-006): si llega `SEAT_UNAVAILABLE`, el asiento se queda con el estado que dicta el servidor y aparece un mensaje en línea junto al mapa y en `aria-live="assertive"`: "El asiento 3C acaba de ser tomado por otro cliente. Elige otro."
- **Límite** (AC-007): "Máximo 4 asientos por reserva." Los asientos disponibles **no** se deshabilitan por el límite: se rechaza con un mensaje, para no ocultar la disponibilidad.
- **Visitante** (AC-008): el mapa se ve. Al pulsar un asiento aparece un diálogo "Inicia sesión para seleccionar asientos" con el botón "Iniciar sesión" (lleva `returnUrl`).
- **Tiempo restante** (D-66, FR-015; reemplaza la exclusión de D-33): el panel "Tu selección" y el resumen del checkout muestran "Tiempo para confirmar: m:ss", calculado con `expiresAt` y `serverTime` de la API (sin depender del reloj del cliente). En el último minuto el texto pasa a "⚠ Último minuto para confirmar" con `--color-warn` sobre `--color-warn-bg`. El valor va en `role="timer"` sin anuncios por segundo; una región `role="status"` anuncia solo a 1:00 y 0:30. Al llegar a 0 muestra "Expirando…" y espera `selection.ended`: el cliente no libera nada por su cuenta. Sin `timing`, el panel conserva el texto estático "Se libera si no confirmas a tiempo".
- **Expiración o cancelación** (`selection.ended`): diálogo no bloqueante: "Tu selección ha caducado y los asientos se han liberado" o "El vuelo ha sido cancelado; tu selección se ha liberado".
- **Vuelo cancelado** (AC-010): el mapa se muestra en solo lectura, con un banner de error "Vuelo cancelado: no se pueden seleccionar asientos".
- **Disposición**: la cuadrícula tiene un pasillo visual entre C y D en el avión S, y entre C y D en el M (ABC | DEF). Las etiquetas de fila y columna se ven siempre.

### 4.4 Checkout — HU-03 (FR-017 a FR-020, AC-011, AC-013, AC-015 a AC-017, AC-019)
```
┌ Confirmar reserva · FN101 BOG → MDE · jue 3 dic 06:30 ──────────────────────┐
│ 1. Pasajeros                         │ Resumen                               │
│   Asiento 3B  Nombre [____________]  │ 2 asientos × COP 289.000              │
│   Asiento 4C  Nombre [____________]  │ Total  COP 578.000                    │
│ 2. Pago (simulado — no se cobra)     │ Se libera si no confirmas a tiempo.   │
│   Número  [____ ____ ____ ____]      │                                       │
│   Vence [MM/AA]  CVV [___]           │                                       │
│   Titular [____________________]     │                                       │
│   ⓘ Datos ficticios. Tarjeta de rechazo de prueba: 4000 0000 0000 0002     │
│ [ Confirmar y pagar COP 578.000 ]   [ Volver al mapa ]                       │
└──────────────────────────────────────────────────────────────────────────────┘
```
- La etiqueta **"Pago simulado — no se cobra"** está siempre visible [REQ BR-007].
- **Validación en el cliente** con la misma regla que D-47 (solo para mejorar la UX; manda el servidor). Errores por campo bajo cada input, con `aria-describedby` y `aria-invalid`. Al enviar con errores aparece un resumen en la parte superior con enlaces a cada campo, y el foco se mueve al resumen (AC-015).
- **Botón "Confirmar":** se deshabilita y muestra "Confirmando…" tras el primer clic, para evitar el doble envío. La idempotencia la garantiza el servidor (AC-014).
- **Errores del servidor**, en un bloque `role=alert` con un mensaje útil y la acción siguiente:
  - `PAYMENT_REJECTED`: "El pago fue rechazado. Tus asientos siguen reservados para ti hasta que caduque la selección; prueba con otra tarjeta." (AC-016)
  - `SELECTION_EXPIRED`: "Tu selección caducó antes de confirmar. No se ha hecho ninguna reserva." con el botón "Volver a elegir asientos". (AC-013)
  - `FLIGHT_CANCELLED`: "El vuelo fue cancelado. No se ha hecho ninguna reserva." (AC-019)
- El número de tarjeta nunca se guarda en el estado persistente del cliente ni en la URL.

### 4.5 Boleto — HU-03 (FR-021 a FR-023, AC-011)
```
┌──────────────────────────────── TARJETA DE EMBARQUE ─┬──────────────┐
│ ✓ Reserva confirmada                                  │ CÓDIGO       │
│ FN101 · BOG → MDE · jue 3 dic · 06:30 → 07:25        │  K7M2QX9P    │
│ 3B  Ana Pérez                                         │              │
│ 4C  Luis Gómez                                        │ 2 asientos   │
│ Pagado (simulado): COP 578.000 · tarjeta •••• 4242   │              │
└──────────────────────────────────────────────────────┴──────────────┘
[ Buscar otro vuelo ]   [ Ver ocupación del vuelo ]
```
- Solo se muestra **después** del 201/200 del servidor [REQ].
- Al cargar, el foco va al encabezado "Reserva confirmada". El código va en monoespaciada grande y se puede seleccionar.
- Diseño de tarjeta de embarque con el talón separado por una línea discontinua, que es la pieza de identidad [PRO]. Se puede imprimir (`@media print`).

### 4.6 Dashboard — HU-04 (FR-024, FR-025, AC-026 a AC-029)
```
┌ Ocupación · FN101 BOG → MDE · jue 3 dic [✓ Programado] ────── ● En vivo ┐
│  Disponibles     Bloqueados      Ocupados        Total                   │
│     24              4               12             40                    │
│  [██████████████████████░░░░■■■■■■■■■■■■]  (barra apilada)               │
│  60 %             10 %             30 %                                  │
│ Ver mapa de asientos →                                                   │
└──────────────────────────────────────────────────────────────────────────┘
```
- Tres cifras grandes con su etiqueta de texto y el total. La barra apilada usa **los mismos rellenos y tramas que el mapa** (consistencia, AC-028) y lleva el texto alternativo "24 disponibles, 4 bloqueados, 12 ocupados de 40".
- Los conteos y porcentajes vienen del servidor (`Occupancy`), así que la suma = total (I1). El porcentaje se redondea solo para mostrarlo.
- Al llegar `occupancy.changed` las cifras cambian sin animación de conteo. Hay una región `aria-live="polite"` con un **resumen con debounce de 2 s** para no saturar al lector de pantalla [PRO].
- Un visitante que llega aquí va a `/login?returnUrl=…` (AC-029).

### 4.7 Admin (FR-003, FR-008, AC-024, AC-025)
- **Resumen por estado** (D-69), encima del buscador: "Resumen de vuelos por estado" con una tarjeta por estado (Programado, Retrasado, Cancelado y Agotado), cada una con la misma insignia de icono y texto que la tabla y el número en cifras tabulares, más el total. Dos opciones de radio: "Todos los vuelos" (por defecto) y "Según la búsqueda". Una nota indica el alcance e incluye los vuelos ya salidos. Al recargarse tras un cambio, una región `aria-live="polite"` anuncia el resumen.
- Tabla de vuelos (número, ruta, salida, estado, disponibles) con un `select` de estado y el botón "Aplicar" por fila.
- **Cancelar requiere confirmación** en un diálogo: "Cancelar FN101 liberará N selecciones activas. Las reservas confirmadas se mantienen. Esta acción no se puede deshacer." con los botones "Cancelar vuelo" y "Volver".
- Si el vuelo está Cancelado, el select queda deshabilitado con el texto "Cancelado (final)".
- El admin no ve acciones de compra (FR-003): el mapa se le muestra en solo lectura.

## 5. Componentes y estados transversales

### 5.1 Componentes [PRO]
`AppHeader`, `ConnectionIndicator`, `FlightSearchForm`, `FlightResultRow`, `FlightStatusBadge`, `SeatMap` (grid), `Seat`, `SeatLegend`, `SelectionPanel`, `PassengerFields`, `PaymentForm`, `ErrorSummary`, `BoardingPass`, `OccupancyStats`, `StackedBar`, `ConfirmDialog`, `Toast/LiveRegion`, `EmptyState`, `Skeleton`.

### 5.2 Carga
- Esqueletos con la forma del contenido (filas de resultados, cuadrícula del mapa) y `aria-busy="true"` en el contenedor.
- Sin spinners a pantalla completa.
- Ninguna acción se habilita mientras no hay snapshot (FR-027).

### 5.3 Vacío
Mensaje que explica el motivo y una acción siguiente (búsqueda sin resultados, selección vacía con el texto "Elige hasta 4 asientos en el mapa").

### 5.4 Error
- Errores de dominio: se usa el mensaje del contrato (`error.message`) y una acción.
- Errores de red o desconocidos: "No pudimos completar la acción. Inténtalo de nuevo." con el botón "Reintentar".
- Nunca se muestran trazas ni códigos internos al usuario. El `code` va a la consola en desarrollo.

### 5.5 Conexión en tiempo real (FR-029, AC-031, AC-032)
| Estado | Indicador en la cabecera | Comportamiento |
|---|---|---|
| Conectado | ● "En vivo" (punto ok + texto) | Normal |
| Desconectado | ◌ "Sin conexión" (círculo vacío, warn) + banner bajo la cabecera: "Sin conexión en tiempo real. Reintentando…" | **Se deshabilitan** seleccionar, quitar y confirmar (AC-032). Lo visible queda marcado "puede no estar actualizado" |
| Reconectando → reconectado | "Reconectando…" → toast "Reconectado" (3 s) | Se resincroniza con el snapshot (protocolo de `realtime-events.md`) antes de rehabilitar las acciones |

Los cambios del indicador se anuncian en `aria-live="polite"`.

## 6. Accesibilidad (WCAG 2.2 AA)
- **Teclado:**
  - todo es operable con Tab, Shift+Tab, Enter y Espacio;
  - el mapa usa *roving tabindex*: es una única parada de Tab y se recorre con las flechas por filas y columnas; Home y End van al principio y final de la fila;
  - Escape cierra los diálogos.
- **Foco visible:** anillo de 2px `--color-focus` con un offset de 2px (2.4.7 y 2.4.11, que exige que no quede oculto). Los diálogos atrapan el foco y lo devuelven al cerrarse. Al cambiar de ruta, el foco va al `h1`.
- **Semántica:**
  - landmarks `header`, `nav` y `main`;
  - un único `h1` por pantalla;
  - el mapa es `role="grid"` con `aria-label="Mapa de asientos FN101"`, filas `role="row"` y asientos `role="gridcell"` con un `button` dentro;
  - los estados del asiento van en el nombre accesible (§4.3).
- **Etiquetas:** todos los inputs tienen `label` visible y `autocomplete` adecuado (`cc-number`, `cc-exp`, `cc-csc`, `cc-name`, `username`, `current-password`).
- **Tamaño de objetivo:** los asientos miden como mínimo **32×32 CSS px** (2.5.8 exige 24×24) y los botones, 44px de alto.
- **Tiempo:** la selección caduca, que es un límite de tiempo esencial de la operación; se avisa de antemano de forma estática (2.2.1, excepción por "tiempo real/esencial").
- **Movimiento:** se respeta `prefers-reduced-motion`.
- **Zoom:** la interfaz es usable con un zoom del 200% y un reflow a 320px (1.4.10).
- **Idioma:** `lang="es"` y fechas con formato `es-CO` en `America/Bogota` (D-45).

## 7. Responsive [PRO]
| Breakpoint | Disposición |
|---|---|
| ≥ 1024px | Mapa y panel de selección lado a lado; resultados en filas con columnas |
| 640–1023px | Panel de selección debajo del mapa, pegado al fondo (*sticky*) con el total y "Continuar" |
| < 640px | Resultados en tarjetas; el mapa ocupa todo el ancho (el avión M de 6 columnas cabe con 32px y pasillo a 320px); checkout en una columna con el resumen arriba |

## 8. Trazabilidad
| Sección | FR / AC / NFR |
|---|---|
| §4.1 | FR-004 a FR-007 · AC-020 a AC-023 |
| §4.3 | FR-009 a FR-016 · AC-001 a AC-010 |
| §4.4, §4.5 | FR-017 a FR-023 · AC-011 a AC-019 |
| §4.6 | FR-024, FR-025 · AC-026 a AC-029 |
| §4.7 | FR-003, FR-008 · AC-024, AC-025 |
| §5.5 | FR-027, FR-029 · AC-030 a AC-032 |
| §2, §6 | NFR-006 · Constitución IX · D-13 |

## 9. Verificación prevista (Validate, con APR)
- Impeccable `audit` y `critique` sobre la UI implementada.
- Recorrido completo solo con teclado.
- Revisión con lector de pantalla del mapa y de los anuncios en vivo.
- Comprobación de contraste en la UI real.
- Capturas en 3 breakpoints.
- Prueba con 2 navegadores (SC-004).
