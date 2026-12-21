# Tasks

## 1. Tests en rojo

- [x] 1.1 `tests/unit/validacion-graphql.test.ts`: `validar()` devuelve los datos o lanza BAD_USER_INPUT (soporte de CA-8)
- [x] 1.2 `tests/resolvers/productos.test.ts`: CA-1 a CA-12 (F2)
- [x] 1.3 `tests/resolvers/productos.test.ts`: CA-13 a CA-15 (F3)

## 2. Implementación en verde

- [x] 2.1 `src/graphql/validacion.ts` con `validar()` y el esquema del filtro (CA-8)
- [x] 2.2 `src/graphql/resolvers/producto.ts`: enum, `Query.productos` y `Query.producto` (CA-1 a CA-11)
- [x] 2.3 Resolvers de `Producto` y `Variedad` (CA-10, CA-12 a CA-15)
- [x] 2.4 Registrar los resolvers en `src/graphql/resolvers/index.ts`

## 3. Cierre

- [x] 3.1 Baterías en verde y `openspec archive f2-f3-catalogo-precio`
