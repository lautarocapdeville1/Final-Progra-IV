# Proposal

## Why

La consigna define una tabla de `extensions.code` y exige que "un error esperado (de los cinco primeros códigos) nunca pueda terminar como `INTERNAL_SERVER_ERROR`". El código ya mapea casi todo, pero hay una brecha: cuando se supera el costo máximo, la regla de validación responde `GRAPHQL_VALIDATION_FAILED`, y la consigna reserva `TOO_MANY_REQUESTS` para "el límite de intentos o de costo". Además ningún test recorre la tabla completa. Cubre TPFINAL-46 (Epic 3: Errores).

## What Changes

- El costo excedido responde `TOO_MANY_REQUESTS` (antes `GRAPHQL_VALIDATION_FAILED`), con el mismo mensaje en castellano.
- Se agrega un test por cada código de la tabla, ejecutado contra operaciones reales de la API.
- Se actualiza `costo.test.ts` (CA-10 de f28) al nuevo código, tras corregir su spec en un commit propio.

Fuera de alcance: `formatError` contra errores de `pg` (TPFINAL-47), el detalle de los errores de Zod (TPFINAL-48), y los códigos de alias y profundidad, que la consigna no tabula y siguen siendo `GRAPHQL_VALIDATION_FAILED`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `api-graphql`: se agrega el requisito de la tabla de códigos de error.
- `seguridad-graphql`: el costo excedido cambia de código (ver f28).

## Impact

- Código: `src/graphql/errores.ts`, `src/graphql/limites.ts`.
- Tests: `tests/resolvers/codigos-de-error.test.ts` (nuevo) y `tests/resolvers/costo.test.ts` (CA-10).
- Docs: `SEGURIDAD-GRAPHQL.md` (falla 28).