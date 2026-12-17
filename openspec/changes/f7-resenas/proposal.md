# Proposal

## Why

Las reseñas del TP4 aceptaban cualquier autor y no validaban largo ni puntaje. La consigna (F7) pide que crear una reseña exija sesión, que el texto tenga entre 1 y 500 caracteres y el puntaje esté entre 1 y 5, y que el texto se guarde tal cual y se escape al mostrarlo (falla 6 del TP4).

## What Changes

- Query pública `resenas`, de la más nueva a la más vieja.
- Mutación `crearResena(texto, puntaje)` que exige sesión; el autor es el usuario logueado (el cliente no lo elige).
- Validación con Zod: texto de 1 a 500 caracteres y no sólo espacios; puntaje entero de 1 a 5.
- El texto se guarda sin modificar; el escape es responsabilidad de quien lo muestra (el front usa `textContent`).

Fuera de alcance: borrar o moderar reseñas, paginación.

## Capabilities

### New Capabilities
- `resenas`: publicación y listado de reseñas de los clientes.

### Modified Capabilities

## Impact

- Código: `src/graphql/resolvers/resena.ts`, `src/graphql/validacion.ts`, `src/services/comentarios.service.ts` (el límite pasa a 500 y lanza `ErrorDeNegocio`; la ruta REST conserva su propio límite de 280 hasta TPFINAL-35).
- Tests: `tests/resolvers/resenas.test.ts`.
