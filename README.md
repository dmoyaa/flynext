# FlyNext — Sistema de Reservas de Vuelos en Tiempo Real

Prototipo de prueba técnica Full Stack Senior: búsqueda de vuelos, selección y bloqueo temporal de asientos en tiempo real, confirmación de reserva con pago simulado y dashboard de ocupación, sin doble reserva.

> **Estado:** fase SDD *Specify*. Aún no hay código ejecutable.

## Documentación
- Requerimientos originales: `docs/source/`
- Constitución: `.specify/memory/constitution.md`
- Especificación: `specs/001-flight-reservation-realtime/spec.md`
- Arquitectura: `docs/architecture.md`
- Uso de IA: `docs/ia.md`
- Backlog Jira: `docs/jira-mapping.md` (proyecto FLYN)
- Gobernanza y decisiones: `docs/governance/`, `docs/decisions/`

## Ejecución local
PENDIENTE (Plan/Implement).

## Usuarios de prueba
Desde `backend/`, con `DATABASE_URL` apuntando a la base local de demostración ya migrada, ejecuta `npx prisma generate`, `npm run build` y `npm run prisma.seed`.

| Usuario | Rol | Contraseña de demostración |
|---|---|---|
| `cliente1` | Cliente | `ClienteDemo1!` |
| `cliente2` | Cliente | `ClienteDemo2!` |
| `admin` | Administrador | `AdminDemo1!` |

## Arquitectura (resumen)
PENDIENTE (Plan). Ver `docs/architecture.md`.
