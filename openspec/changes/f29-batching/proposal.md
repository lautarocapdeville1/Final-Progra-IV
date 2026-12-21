# Proposal

## Why

Con batching HTTP, una sola petición trae un arreglo de operaciones (`[ {query}, {query}, … ]`) y cada una se ejecuta por separado: es otra forma de esquivar el límite de alias, el costo y el rate limiter de login, porque cada operación del arreglo pasa su propia validación. Cubre la falla 29.

## What Changes

- El batching queda deshabilitado de forma explícita (`allowBatchedHttpRequests: false`) en `crearServidor`.
- Un arreglo de operaciones por `POST /graphql` se rechaza con HTTP 400 sin ejecutar ninguna.
- Las peticiones normales (un objeto con `query`) siguen funcionando.

Fuera de alcance: permitir batching con un máximo de 5; el front hace una petición por operación y no lo necesita.

## Capabilities

### New Capabilities

### Modified Capabilities
- `seguridad-graphql`: se agrega el rechazo del batching.

## Impact

- Código: `src/graphql/servidor.ts`.
- Tests: `tests/integracion/batching.test.ts`.