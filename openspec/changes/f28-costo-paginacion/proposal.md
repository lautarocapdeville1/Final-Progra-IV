# Proposal

## Why

La API GraphQL permitía solicitar listas completas sin limitar la cantidad de elementos devueltos. Además, las consultas anidadas podían generar operaciones de costo elevado y consumir recursos excesivos.

Esta modificación aborda la falla de seguridad 28 mediante paginación y análisis estático del costo de las operaciones.

## What Changes

- Incorporar los argumentos `limite` y `desplazamiento` en las consultas de productos, pedidos, reseñas, usuarios y en `Mesa.pedidos`.
- Establecer un límite predeterminado de 20 elementos y un máximo de 50.
- Validar los argumentos de paginación y devolver `BAD_USER_INPUT` cuando sean inválidos.
- Incorporar una regla de validación de costo estático de operaciones GraphQL.
- Establecer un costo máximo permitido de 3000.
- Rechazar operaciones que superen ese costo con `TOO_MANY_REQUESTS`, antes de ejecutar resolvers.

## Capabilities

- seguridad-graphql

## Impact

- SDL: `src/graphql/schema.graphql`.
- Paginación: `src/graphql/paginacion.ts`.
- Validación de costo: `src/graphql/limites.ts`.
- Configuración del servidor: `src/graphql/servidor.ts`.
- Pruebas: `tests/resolvers/costo.test.ts`.
- Resolución de listas y argumentos de paginación en los resolvers correspondientes.

## Out of Scope

- Implementar paginación basada en cursores.
- Incorporar límites SQL `LIMIT/OFFSET` en las consultas a la base de datos.
- Medir el costo real de ejecución de cada operación.
- Modificar el comportamiento de las funcionalidades ajenas a la falla 28.

## Acceptance Criteria

- CA-7: `productos` respeta los argumentos de límite y desplazamiento.
- CA-8: las consultas sin argumentos devuelven como máximo 20 reseñas.
- CA-9: los argumentos inválidos producen `BAD_USER_INPUT` y no devuelven la lista.
- CA-10: las operaciones cuyo costo supera 3000 son rechazadas antes de ejecutar resolvers.
