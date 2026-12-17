# Proposal

## Why

Hoy, para mostrar un pedido, el front hace una llamada por el pedido, otra por cada producto y otra por la mesa. Con `crearPedido` (F4) el cliente arma el pedido y, en la misma respuesta, recibe el total y la mesa que necesita. Además, la validación del TP4 (falla 9) tiene que mantenerse: entre 1 y 20 ítems, cada uno con una cantidad entera entre 1 y 20.

## What Changes

- Mutación `crearPedido(input: NuevoPedidoInput!): Pedido!` con `mesaId` opcional (sin mesa = para retirar en la barra).
- Validación con Zod: entre 1 y 20 ítems, cantidad entera entre 1 y 20, ids de producto enteros.
- La API calcula el total con `calcularPrecio()` y crea el pedido en estado `PENDIENTE`.
- Una mesa o un producto inexistente (o dado de baja) devuelve `BAD_USER_INPUT` y no se guarda nada.
- Se resuelven `Pedido` (`id`, `estado`, `total`, `creadoEn`, `mesa`, `items`), `ItemPedido` (`producto`, `cantidad`, `subtotal`) y `Mesa` (`id`, `numero`).

Fuera de alcance: consultar un pedido por id (F5), la cola de la barra y los cambios de estado (F6), `Mesa.pedidos` (F6), DataLoader (F10).

## Capabilities

### New Capabilities
- `pedidos`: alta, consulta y ciclo de vida de los pedidos de la cafetería.

### Modified Capabilities

## Impact

- Código: `src/graphql/resolvers/pedido.ts`, `src/graphql/resolvers/mesa.ts`, `src/graphql/validacion.ts`, `src/services/pedidos.service.ts` (nueva función `crearPedido`), `src/services/mesas.service.ts`, `src/services/errores.ts`.
- La API REST sigue usando su `crear()` hasta TPFINAL-35.
- Tests: `tests/resolvers/crear-pedido.test.ts`, `tests/integracion/crear-pedido.test.ts`.
