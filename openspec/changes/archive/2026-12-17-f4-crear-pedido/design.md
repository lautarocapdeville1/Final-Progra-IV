# Design

## Context

`pedidos.service.crear()` del TP4 recibe `mesa` y `cliente` como texto y lanza `Error` genéricos (que en GraphQL terminarían como `INTERNAL_SERVER_ERROR`). La base ya tiene `mesas` y `pedidos.mesa_id` (TPFINAL-34). Los estados se guardan como `abierto`, `preparando`, `listo`, `entregado` y `cancelado`.

## Goals / Non-Goals

**Goals:** mutación `crearPedido`, resolvers de `Pedido`, `ItemPedido` y `Mesa` (sin `pedidos`), errores de negocio como `BAD_USER_INPUT`.

**Non-Goals:** `pedido(id)`, la cola y los estados (F5, F6), loaders (F10), migrar la ruta REST.

## Decisions

- **Errores de negocio** (`src/services/errores.ts`): `ErrorDeNegocio` con un tipo (`entrada` o `no-encontrado`) y un mensaje para el cliente. Los servicios no conocen GraphQL; `deNegocio()` en `src/graphql/errores.ts` envuelve la llamada y lo traduce a `BAD_USER_INPUT` o `NOT_FOUND`. Cualquier otro error sigue el camino de `formatError` (genérico).
- **Servicio** `pedidos.crearPedido({ mesaId, items })`: verifica la mesa con `mesas.obtener()`, trae todos los productos del pedido en una sola consulta (`catalogo.obtenerVarios(ids)`, activos), calcula `precio_unitario = calcularPrecio(producto)` y el total, inserta el pedido con `estado = 'abierto'` y sus ítems. Todas las verificaciones se hacen **antes** del primer INSERT (CA-8).
- **Validación** (`esquemaNuevoPedido` con Zod): `mesaId` entero positivo opcional; `items` de 1 a 20; `productoId` entero positivo (`idEntero`); `cantidad` entero de 1 a 20. Mensajes fijos.
- **Enum** `EstadoPedido`: resolver de enum con `PENDIENTE <-> 'abierto'`, etc.
- **Resolvers de campo** (`src/graphql/resolvers/pedido.ts` y `mesa.ts`):
  - `Pedido.mesa` → `mesas.obtener(mesa_id)` o `null`; `Pedido.items` → `pedidos.itemsDe(id)`; `total` → entero; `creadoEn` → `toISOString()`.
  - `ItemPedido.producto` → `catalogo.obtener(producto_id)` (aunque esté dado de baja: el pedido histórico lo muestra); `subtotal` → `precio_unitario × cantidad`.
  - En F10 estas llamadas pasan a DataLoader.
- El total y los subtotales los calcula sólo el servidor: el input no tiene campos de precio y GraphQL rechaza campos desconocidos (CA-9).

## Risks / Trade-offs

- Sin transacción explícita: si la base falla entre el INSERT del pedido y el de los ítems, quedaría un pedido sin ítems. Las validaciones previas evitan los casos de negocio; una transacción se puede sumar en un refactor.
- `crearPedido` es público (no requiere sesión), como en el TP4. El abuso masivo queda cubierto por los límites de costo y batching (fallas 28 y 29).
