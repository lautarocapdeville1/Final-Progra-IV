# Design

## Context

F4 dejó resueltos `Pedido`, `ItemPedido` y el enum `EstadoPedido`. Falta la query raíz.

## Goals / Non-Goals

**Goals:** `Query.pedido` pública con `NOT_FOUND`.

**Non-Goals:** control de acceso por dueño del pedido (la consigna define que el id alcanza), cola de la barra (F6).

## Decisions

- **Servicio**: `pedidos.obtener(id)` con `SELECT * FROM pedidos WHERE id = $1`.
- **Resolver**: `idEntero(id)`; si es `null` o el servicio no encuentra el pedido, se lanza `noEncontrado('El pedido no existe.')`. El mensaje es fijo (no repite el id).
- `pedido` no exige sesión; los campos sensibles que se alcanzan a través de la relación (`Pedido.mesa.pedidos`) se protegen en su propio resolver en F6 (falla 30).

## Risks / Trade-offs

- Los ids son secuenciales: alguien puede recorrer `pedido(id)` y ver pedidos ajenos (estado, ítems, total; no hay datos personales). La consigna lo acepta ("conocer el id alcanza"); se documenta en SEGURIDAD-GRAPHQL.md como riesgo y se podría cambiar a un id no adivinable (UUID) en un proyecto real.
