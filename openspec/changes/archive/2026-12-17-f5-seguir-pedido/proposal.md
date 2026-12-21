# Proposal

## Why

El cliente que hizo un pedido quiere saber en qué estado está sin crear una cuenta (F5). Conocer el id del pedido alcanza, como en el TP3.

## What Changes

- Query `pedido(id: ID!): Pedido` pública (no requiere sesión).
- Devuelve el estado, los ítems, el total y la mesa del pedido.
- Un id inexistente o inválido devuelve `NOT_FOUND`.

Fuera de alcance: la lista de pedidos y los cambios de estado (F6), `Mesa.pedidos` (F6, con control de rol por campo), DataLoader (F10).

## Capabilities

### New Capabilities

### Modified Capabilities
- `pedidos`: se agrega el seguimiento público de un pedido por id.

## Impact

- Código: `src/graphql/resolvers/pedido.ts` (`Query.pedido`), `src/services/pedidos.service.ts` (`obtener`).
- Tests: `tests/resolvers/seguir-pedido.test.ts`.
