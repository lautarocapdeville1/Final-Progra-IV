# Proposal

## Why

Con alias, una sola petición HTTP puede ejecutar la misma operación decenas de veces: `a1: login(...) a2: login(...) …` prueba muchas contraseñas, y `a1: productos … a50: productos` multiplica la carga. El límite por petición del rate limiter HTTP no lo ve. Cubre la falla 26.

## What Changes

- Una regla de validación rechaza los documentos con más de 10 alias.
- El rechazo ocurre antes de ejecutar: ningún resolver corre (ningún `login` cuenta ni inicia sesión).
- Respuesta `GRAPHQL_VALIDATION_FAILED` con un mensaje en castellano que no refleja la entrada.

Fuera de alcance: profundidad, costo y batching (fallas 27 a 29) y el límite de intentos de login (falla 12, ya hecho en F8).

## Capabilities

### New Capabilities

### Modified Capabilities
- `seguridad-graphql`: se agrega el límite de alias.

## Impact

- Código: `src/graphql/limites.ts` (nuevo), `src/graphql/servidor.ts`.
- Tests: `tests/resolvers/alias.test.ts`.