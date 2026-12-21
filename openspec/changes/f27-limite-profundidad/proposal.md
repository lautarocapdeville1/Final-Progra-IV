# Proposal

## Why

El esquema tiene ciclos: `Pedido.mesa` devuelve una `Mesa` y `Mesa.pedidos` devuelve `Pedido`s. Sin límite, `pedido { mesa { pedidos { mesa { pedidos { … } } } } }` se puede anidar tanto como quepa en el body y cada nivel dispara más consultas. Cubre la falla 27.

## What Changes

- Una regla de validación rechaza las operaciones con más de 6 niveles de campos (el campo raíz cuenta como nivel 1).
- La profundidad incluye lo que entra por fragmentos (`...f`) y fragmentos en línea, que no suman niveles por sí mismos.
- `__typename` y los campos de introspección no cuentan.
- Respuesta `GRAPHQL_VALIDATION_FAILED` con "La operación supera la profundidad máxima de 6 niveles.".

Fuera de alcance: costo y paginación (falla 28), alias (falla 26) y batching (falla 29).

## Capabilities

### New Capabilities

### Modified Capabilities
- `seguridad-graphql`: se agrega el límite de profundidad.

## Impact

- Código: `src/graphql/limites.ts`, `src/graphql/servidor.ts` (sin cambios si ya usa `reglasDeLimites`).
- Tests: `tests/resolvers/profundidad.test.ts`.