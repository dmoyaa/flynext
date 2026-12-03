# FlyNext — Sistema de Reservas de Vuelos en Tiempo Real

Prototipo de prueba técnica Full Stack Senior: búsqueda de vuelos, selección y bloqueo temporal de asientos en tiempo real, confirmación de reserva con pago simulado y dashboard de ocupación, sin doble reserva.

## Requisitos

- Node.js 22 y npm. Con nvm, `nvm install` y `nvm use` leen `.nvmrc`.
- Docker con el complemento Compose y Git.
- Puertos locales 3000, 4200, 5432 y 5433 disponibles según los servicios que se ejecuten.

## Arranque local

Desde la raíz del repositorio, en la primera instalación, prepara PostgreSQL y el entorno del backend.

```bash
docker compose up -d postgres
cp backend/.env.example backend/.env
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm run prisma.seed
npm run start:dev
```

En otra terminal, arranca el frontend.

```bash
cd frontend
npm ci
npm start
```

Abre [FlyNext](http://localhost:4200). El backend responde en [`/api/health`](http://localhost:3000/api/health). El seed crea los 6 vuelos de demostración y 10 vuelos diarios de hoy a hoy + 7 (D-67). Repetirlo otro día añade los días que faltan sin duplicar nada y conserva los vuelos existentes y sus reservas.

## Usuarios y demo

| Usuario | Rol | Contraseña de demostración |
|---|---|---|
| `cliente1` | Cliente | `ClienteDemo1!` |
| `cliente2` | Cliente | `ClienteDemo2!` |
| `admin` | Administrador | `AdminDemo1!` |

1. En una ventana, busca BOG → MDE para mañana y abre el mapa de un vuelo con asientos disponibles. Abre el mismo vuelo en otra sesión de navegador.
2. Inicia sesión con `cliente1` en la primera sesión y con `cliente2` en la segunda. Bloquea un asiento y comprueba que en la otra sesión aparece como bloqueado por otro cliente. Al liberarlo o vencer el bloqueo, se vuelve a mostrar disponible.
3. Continúa al checkout. Introduce un pasajero por asiento y usa solo datos ficticios. Usa `4111 1111 1111 1111` para un pago simulado aprobado o `4000 0000 0000 0002` para simular un rechazo. Completa el vencimiento con un mes futuro, el CVV con `123` y el titular con un nombre ficticio.
4. Con el pago aprobado, comprueba que aparece el boleto y que el asiento se muestra ocupado en la segunda sesión. Abre el dashboard para ver los mismos conteos que en el mapa.
5. Con `admin`, busca el mismo vuelo en Administración y cámbialo a Retrasado. La búsqueda abierta refleja el cambio. Al confirmar una cancelación, se liberan los bloqueos vigentes y se conservan las reservas confirmadas.

## Pruebas

Las suites de integración y tiempo real usan PostgreSQL de pruebas en `127.0.0.1:5433/flynext_test`. Ejecuta desde la raíz y luego entra a `backend`.

```bash
docker compose up -d postgres-test
cd backend
npm test
npm run test:integration -- --runInBand
npm run test:realtime -- --runInBand
```

Para la prueba de punta a punta, detén los servidores de desarrollo de los puertos 3000 y 4200 y deja PostgreSQL de pruebas en ejecución. Playwright inicia los servidores, aplica las migraciones en `flynext_test` y usa un vuelo y usuarios temporales. Desde `frontend`:

```bash
npx playwright install chromium
npm run test:e2e
```

## Arquitectura

Angular consume la API REST de NestJS y se suscribe a Socket.IO en el mismo backend. Prisma usa PostgreSQL para las lecturas y transacciones. Las mutaciones de un vuelo se serializan por su fila, los bloqueos se aplican de forma atómica y los eventos se emiten tras el commit. Al reconectar, el cliente recupera el estado vigente con REST. [Arquitectura y concurrencia](docs/architecture.md)

## Documentación

- [Requerimientos originales](docs/source/) y [especificación](specs/001-flight-reservation-realtime/spec.md)
- [Diseño UX/UI](docs/design/ux-ui.md) y [guion completo de demo](specs/001-flight-reservation-realtime/quickstart.md)
- [Uso de IA](docs/ia.md), [backlog Jira](docs/jira-mapping.md), [gobernanza](docs/governance/) y [decisiones](docs/decisions/)
