# Proposal

## Why

La API REST del TP4 tiene una ruta por pantalla y cada pantalla nueva pide otra. La consigna (F1) pide que toda la API viva en un único endpoint `POST /graphql`, y TPFINAL-33 pide montarlo sobre el Express del TP4 con el usuario de la sesión en el contexto.

## What Changes

- Se monta Apollo Server 4 sobre Express con `expressMiddleware` en `POST /graphql`.
- `GET /graphql` (y cualquier otro método) responde 405: las mutaciones nunca se aceptan por GET.
- Se habilita `csrfPrevention` de Apollo: una petición "simple" (por ejemplo `text/plain` desde un formulario de otro sitio) se rechaza.
- El contexto de cada operación lleva el usuario de la sesión con cookie del TP4 (o `null`), la IP y una forma de iniciar o cerrar la sesión.
- `formatError` deja pasar los errores esperados con su `extensions.code` y convierte cualquier otro en `INTERNAL_SERVER_ERROR` con un mensaje genérico, sin stack ni SQL.
- `GET /api/salud` sigue respondiendo (healthcheck de Docker).

Fuera de alcance: los resolvers de cada funcionalidad (F2 a F10), los límites de profundidad, costo, alias, batching y tamaño (fallas 27 a 32) y la eliminación de las rutas REST (TPFINAL-35).

## Capabilities

### New Capabilities
- `api-graphql`: transporte HTTP de la API GraphQL (endpoint, métodos aceptados, protección CSRF, contexto de sesión y formato de los errores).

### Modified Capabilities

## Impact

- Código: `src/app.ts`, `src/graphql/servidor.ts`, `src/graphql/contexto.ts`, `src/graphql/errores.ts`, `src/graphql/seguridad.ts`, `src/graphql/resolvers/index.ts`.
- Dependencias: `@apollo/server` 4.13 y `graphql` 16 (ya instaladas).
- Tests: `tests/integracion/endpoint.test.ts`, `tests/unit/contexto.test.ts`, `tests/unit/format-error.test.ts`.
