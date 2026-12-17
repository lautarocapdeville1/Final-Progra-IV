# Design

## Context

F4 y F5 dejaron `Pedido`, `ItemPedido` y `EstadoPedido`. La base guarda los estados como `abierto`, `preparando`, `listo`, `entregado` y `cancelado`, y el resolver del enum los traduce.

## Goals / Non-Goals

**Goals:** cola del personal, cambios de estado con transiciones válidas, autorización en cada resolver y en el campo `Mesa.pedidos`.

**Non-Goals:** front de la barra, suscripciones en tiempo real (la pantalla refresca cada 10 s), loaders (F10).

## Decisions

- **Autorización** (`src/graphql/autorizacion.ts`): `exigirSesion(ctx)` lanza `UNAUTHENTICATED` sin usuario; `exigirRol(ctx, roles)` además lanza `FORBIDDEN` si el rol no está en la lista. Devuelven el usuario. Los roles se escriben como en la base (`'barista'`). Se usa en cada resolver protegido (no sólo en la raíz).
- **Transiciones** (dominio, `pedidos.service.ts`): tabla `TRANSICIONES: Record<EstadoPedido, EstadoPedido[]>` y `transicionValida(desde, hasta)`, función pura con test unitario de todas las combinaciones.
- **Cambio de estado**: `cambiarEstadoPedido(id, estado)` lee el pedido (`NOT_FOUND` si no está), valida la transición (`ErrorDeNegocio('entrada', …)`) y hace `UPDATE … WHERE id = $1 AND estado = $2` con el estado leído. Si otra persona lo cambió en el medio, el UPDATE no toca filas y se responde `BAD_USER_INPUT` (no hay dos transiciones sobre el mismo estado).
- **Mensaje de transición**: usa las etiquetas del enum de GraphQL (`PENDIENTE`, `LISTO`…), que vienen de una lista cerrada; nunca texto libre del usuario.
- **Listado**: `listarPedidos({ mesaId, estado })` arma el WHERE con parámetros `$n` y ordena por `creado_en, id`.
- **Mesa.pedidos** (`src/graphql/resolvers/mesa.ts`): `exigirRol(ctx, PERSONAL)` y `listarPedidos({ mesaId: mesa.id, estado })`. Como `pedidos` es no nulo, el error deja `mesa` en `null` y no se filtra nada.

## Risks / Trade-offs

- La cola se pide con dos alias (`PENDIENTE` y `EN_PREPARACION`) porque el esquema de referencia filtra por un solo estado; es una consulta HTTP.
- El control de rol es en código (no con directiva `@auth`); es explícito y se prueba resolver por resolver.
