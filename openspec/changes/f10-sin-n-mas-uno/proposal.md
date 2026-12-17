# Proposal

## Why

Con resolvers de campo, una consulta que trae 20 pedidos con sus ítems, productos y mesas dispara una consulta SQL por cada pedido, por cada ítem y por cada mesa (el problema N+1). Es justamente la lentitud que motivó la migración. La consigna (F10) pide resolverlo con DataLoader y demostrarlo con un test que cuente las consultas a la base.

## What Changes

- Loaders por petición (en el contexto): producto por id, mesa por id, ítems por pedido y pedidos por mesa y estado.
- `Pedido.mesa`, `Pedido.items`, `ItemPedido.producto` y `Mesa.pedidos` usan los loaders.
- Los servicios suman funciones por lote (`= ANY($1::int[])`), siempre parametrizadas.
- Test de integración que cuenta las consultas SQL de una petición HTTP.

Fuera de alcance: caché entre peticiones, límites de costo y profundidad (fallas 27 y 28).

## Capabilities

### New Capabilities

### Modified Capabilities
- `pedidos`: se agrega un requisito de rendimiento sobre la cantidad de consultas a la base por petición.

## Impact

- Código: `src/graphql/loaders.ts`, `src/graphql/contexto.ts`, `src/graphql/resolvers/pedido.ts`, `src/graphql/resolvers/mesa.ts`, `src/services/mesas.service.ts`, `src/services/pedidos.service.ts`.
- Tests: `tests/integracion/n-mas-uno.test.ts`, `tests/unit/loaders.test.ts`; el helper de contextos falsos suma los loaders.
