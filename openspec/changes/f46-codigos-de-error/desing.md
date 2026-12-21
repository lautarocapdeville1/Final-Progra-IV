# Design

## Context

`src/graphql/errores.ts` ya tiene un constructor por código (`errorEntrada`, `noEncontrado`, `noAutenticado`, `prohibido`, `demasiadosIntentos`) y `deNegocio()` traduce `ErrorDeNegocio` a `BAD_USER_INPUT` o `NOT_FOUND`. Todos los resolvers que llaman a servicios con `ErrorDeNegocio` pasan por `deNegocio()`. `formatearError` (seguridad.ts) deja pasar sólo los códigos esperados.

La única brecha es `limiteDeCosto` (limites.ts): llama a `contexto.reportError(new GraphQLError(...))` sin `extensions.code`, y Apollo lo completa con `GRAPHQL_VALIDATION_FAILED`.

## Goals / Non-Goals

**Goals:** que cada fila de la tabla de la consigna tenga un test contra una operación real, y que el costo excedido use `TOO_MANY_REQUESTS`.

**Non-Goals:** cambiar el código de alias y profundidad; tocar `formatearError`; devolver el detalle de Zod.

## Decisions

- Nuevo constructor `limiteSuperado(mensaje)` en `errores.ts`, que crea un `GraphQLError` con `TOO_MANY_REQUESTS`. `demasiadosIntentos` pasa a delegar en él: un solo lugar define el código.
- `limiteDeCosto` usa `limiteSuperado` con el mismo mensaje fijo, que no refleja la entrada del usuario.
- `TOO_MANY_REQUESTS` ya está en `CODIGOS_ESPERADOS` de `formatearError`, así que el mensaje y el código llegan al cliente sin cambios.
- Una regla de validación hace que Apollo responda HTTP 400 aunque el código sea `TOO_MANY_REQUESTS`: el código del error está en `extensions`, no en el status HTTP, que es lo que pide la consigna.

## Risks / Trade-offs

- El front no depende del código del error (usa `message`), pero un cliente externo que filtrara por `GRAPHQL_VALIDATION_FAILED` dejaría de ver el costo excedido. Aceptable: el cliente es el propio front.
- Los CA-1 a CA-5 y CA-7 nacen en verde, porque el comportamiento ya existía; sólo el CA-6 nace en rojo.