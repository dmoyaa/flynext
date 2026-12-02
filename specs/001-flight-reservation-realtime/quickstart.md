# Quickstart — 001 Flight Reservation Realtime

> PL-5b (APR-026). Guía de arranque local y demo. Los nombres de scripts npm son **propuestos** y se fijan en Tasks/Implement. Esta guía es la base del README (NFR-005).

## Requisitos previos
- Node.js 22 (`nvm install` y `nvm use` leen `.nvmrc`).
- Docker Engine con Compose v2+.
- Git.

## Arranque
1. `git clone https://github.com/dmoyaa/flynext.git && cd flynext`
2. `nvm install && nvm use`
3. `cp backend/.env.example backend/.env`. Los valores de desarrollo sirven tal cual; para la demo se puede reducir `LOCK_TTL_SECONDS`.
4. `docker compose up -d postgres`
5. Backend:
   ```bash
   cd backend
   npm ci
   npx prisma migrate deploy
   npx prisma db seed        # idempotente (R10)
   npm run start:dev         # http://localhost:3000
   ```
6. Frontend (otra terminal):
   ```bash
   cd frontend
   npm ci
   npm start                 # http://localhost:4200
   ```

## Usuarios de demo
`cliente1` y `cliente2` (CLIENT) y `admin` (ADMIN). Las contraseñas de demo se definen en el seed y se publican en el README. No son secretos reales (NFR-008).

## Guion de demo (SC-004 a SC-007)
1. **Ventana A** (normal): login con `cliente1`. **Ventana B** (incógnito): login con `cliente2`. Las dos abren el mismo vuelo.
2. A bloquea 2 asientos → B los ve bloqueados (ajenos) sin recargar, y A los ve como propios.
3. B intenta bloquear uno de ellos → rechazo `SEAT_UNAVAILABLE`.
4. Con un `LOCK_TTL_SECONDS` corto, se espera la expiración → los asientos vuelven a estar disponibles en las dos ventanas.
5. A bloquea y confirma con pasajeros y la tarjeta de prueba → boleto con código. B ve los asientos ocupados.
6. Confirmar con `4000 0000 0000 0002` → "pago rechazado" (D-47).
7. **Dashboard** (cliente o admin): los conteos cambian en vivo y suman el total.
8. **Admin**: cambia un vuelo a Retrasado o Cancelado → la búsqueda abierta en otra ventana se actualiza. Al cancelar, se liberan los bloqueos.
9. El vuelo casi lleno (R10) pasa a **Agotado** al bloquear o confirmar los últimos asientos, y vuelve a su estado anterior si se liberan.

## Pruebas
```bash
docker compose up -d postgres-test
cd backend
npm test                    # unitarias
npm run test:integration    # concurrencia, expiración y carrera (BD real)
npm run test:realtime       # 2 clientes socket.io-client
cd ../frontend && npx playwright test   # E2E (P2)
```
