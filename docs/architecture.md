# Arquitectura

> Entregable obligatorio [PDF p.3–4 §6.2]. Esqueleto creado en Specify. Se completa en la fase Plan (FLYN-8 / TEC-02).
> Ninguna tecnología está decidida todavía: las decisiones D-02 (Node), D-03 (Docker) y D-35 (datos semilla) están pendientes.

## 1. Diagrama de arquitectura
PENDIENTE (Plan). Diagrama Mermaid de los componentes cliente, servidor, tiempo real y persistencia.

## 2. Justificación de la arquitectura
PENDIENTE (Plan).

## 3. Manejo de concurrencia
Requisitos que el diseño debe cumplir (especificación y constitución):
- Cero doble reserva (Constitución II, no negociable; BR-001).
- El servidor es la única autoridad sobre el estado de los asientos (Constitución IV).
- Bloqueo atómico de una selección multi-asiento, confirmación todo o nada (D-24) y expiración configurable (D-25).
- Carrera entre confirmación y expiración: un único resultado (AC-018).

Mecanismo elegido: PENDIENTE (Plan).

## 4. Tiempo real
- Definición aprobada (D-34): el cambio se ve sin recargar una vez confirmado por el servidor; sin métricas numéricas.
- Mecanismo elegido: PENDIENTE (Plan).

## 5. Decisiones técnicas (ADR)
PENDIENTE (Plan). Referencia: `docs/decisions/decision-log.md`.
