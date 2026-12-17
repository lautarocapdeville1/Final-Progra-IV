# Proposal

## Why

El menú del celular necesita sólo nombre y precio; el panel, otros campos. Con GraphQL cada pantalla pide lo que necesita del catálogo (F2), y el precio tiene que salir siempre de `calcularPrecio()` del dominio, sin que la API ni el front lo recalculen (F3).

## What Changes

- `productos(filtro)` filtra por tipo, origen, texto y precio máximo, siempre con consultas parametrizadas (falla 2 del TP4).
- `producto(id)` devuelve el producto o `null` si no existe (también para ids no numéricos o productos dados de baja).
- `Producto` expone `tipo` (enum), `tamanio`, `gramosCafe`, `variedad { nombre descripcion }` y `precio`.
- `precio` es el resultado de `calcularPrecio()` en pesos enteros.
- Validación de los filtros con Zod: un texto de más de 100 caracteres o un precio máximo negativo devuelven `BAD_USER_INPUT`.

Fuera de alcance: alta, baja y edición de productos (siguen en el panel por REST hasta la migración del front), paginación y límites de costo (falla 28).

## Capabilities

### New Capabilities
- `catalogo`: consulta del menú (listado con filtros, producto por id, origen del café) y precio de cada producto.

### Modified Capabilities

## Impact

- Código: `src/graphql/resolvers/producto.ts`, `src/graphql/validacion.ts`, `src/graphql/resolvers/index.ts`.
- Servicios: `catalogo.service.listar` y `obtener` (sin cambios de lógica).
- Tests: `tests/resolvers/productos.test.ts`, `tests/unit/validacion-graphql.test.ts`.
