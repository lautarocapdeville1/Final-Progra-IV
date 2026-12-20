# Proposal

## Why

La introspección (`__schema`, `__type`) le entrega a cualquiera el mapa completo de la API: tipos, campos, argumentos y mutaciones, incluso las que son sólo para el personal. En producción no hace falta (el front ya conoce el esquema) y le ahorra el reconocimiento a un atacante. Cubre la falla 25.

## What Changes

- `crearServidor(entorno)` cierra la introspección cuando el entorno es `production` y la deja abierta en desarrollo y test.
- Las consultas `__schema` y `__type` en producción se rechazan en la validación, antes de ejecutar nada.
- `__typename` sigue funcionando (lo usan los clientes y el test de salud).

Fuera de alcance: las sugerencias "Did you mean…" de los errores de validación, el Sandbox (ya deshabilitado en F1) y los límites de alias, profundidad, costo y batching (fallas 26 a 29).

## Capabilities

### New Capabilities
- `seguridad-graphql`: límites y cierres de la API GraphQL contra el reconocimiento y el abuso.

### Modified Capabilities

## Impact

- Código: `src/graphql/servidor.ts`.
- Tests: `tests/resolvers/introspeccion.test.ts`.