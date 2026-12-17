# Design

## Context

`catalogo.service.listar(filtros)` ya filtra por tipo, variedad y texto con consultas parametrizadas y devuelve cada producto con `precio = calcularPrecio(producto)`. `obtener(id)` devuelve un producto por id. La base guarda el tipo en minúscula (`espresso`, `filtrado`, `pasteleria`) y las columnas `tamano` y `gramos`.

## Goals / Non-Goals

**Goals:** resolvers delgados para `productos`, `producto`, `Producto` y `Variedad`; validación de los filtros con Zod; el precio siempre del dominio.

**Non-Goals:** ABM de productos por GraphQL, paginación y costo (falla 28), caché.

## Decisions

- **Enum**: el resolver de enum `TipoProducto` traduce `EXPRESO <-> 'espresso'`, etc. (los valores ya están en `codegen.ts` como `enumValues`). El filtro llega al resolver con el valor interno y se pasa tal cual al servicio.
- **Resolvers** (`src/graphql/resolvers/producto.ts`):
  - `Query.productos`: valida el filtro con Zod, llama a `catalogo.listar({ tipo, variedad: origen, q: texto })` y, si hay `precioMax`, filtra por `producto.precio` (que ya viene de `calcularPrecio()`; el resolver no recalcula).
  - `Query.producto`: si el id no es un entero positivo devuelve `null` sin consultar la base (evita el error de PostgreSQL al convertir `"abc"`); si el producto no existe o está inactivo, `null`.
  - `Producto`: `tamanio <- tamano`, `gramosCafe <- gramos`, `variedad <- variedad` (texto u `null`), `precio <- precio` del servicio.
  - `Variedad`: el mapper es el nombre del origen; `descripcion` sale de `NOTAS_ORIGEN` del catálogo.
- **Validación** (`src/graphql/validacion.ts`): `validar(esquemaZod, datos)` devuelve los datos tipados o lanza `BAD_USER_INPUT` con el primer mensaje de Zod. Los mensajes son fijos y no repiten la entrada. Se reutiliza en las mutaciones (F4, F6 a F9).
- **Servicios**: sin cambios. El filtro por `precioMax` se hace en el resolver sobre el resultado del servicio porque el precio es un cálculo del dominio y no una columna.

## Risks / Trade-offs

- Filtrar `precioMax` en memoria trae el catálogo completo; con 20 productos no importa. Si creciera, el cálculo podría pasar a SQL replicando la fórmula (riesgo: dos fuentes del precio).
- Inyección SQL: los filtros viajan como variables de GraphQL y el servicio los pasa como parámetros `$n`; CA-7 lo cubre.
