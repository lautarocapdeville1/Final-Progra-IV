# Proposal

## Why

La barista quiere una pantalla con la cola de pedidos pendientes y poder avanzarlos (F6). Con REST eso pedía rutas nuevas; con GraphQL alcanza con `pedidos(estado)` y `cambiarEstadoPedido`, reservados al personal y con transiciones de estado controladas.

## What Changes

- Query `pedidos(mesaId, estado)` para BARISTA, MOZO y ADMIN, del más viejo al más nuevo (orden de cola).
- Mutación `cambiarEstadoPedido(id, estado)` para BARISTA y ADMIN, sólo con transiciones válidas: `PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO`, y `CANCELADO` únicamente desde `PENDIENTE`.
- `Mesa.pedidos(estado)` controla el rol en su propio resolver: una query pública (`pedido { mesa { pedidos } }`) no llega a los pedidos de otros clientes (falla 30).
- Helper de autorización reutilizable (`exigirSesion`, `exigirRol`) para F6 a F9.

Fuera de alcance: la pantalla `barra.html` (epic del frontend), DataLoader (F10), directiva `@auth`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `pedidos`: se agregan la cola del personal, los cambios de estado y el acceso por rol a los pedidos de una mesa.

## Impact

- Código: `src/graphql/autorizacion.ts`, `src/graphql/resolvers/pedido.ts`, `src/graphql/resolvers/mesa.ts`, `src/services/pedidos.service.ts` (`listarPedidos`, `transicionValida`, `cambiarEstadoPedido`).
- Tests: `tests/unit/autorizacion.test.ts`, `tests/unit/transiciones.test.ts`, `tests/resolvers/cola-barra.test.ts`.
