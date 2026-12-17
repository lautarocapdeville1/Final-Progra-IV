# Tasks

## 1. Tests en rojo

- [x] 1.1 `tests/unit/autorizacion.test.ts`: `exigirSesion` / `exigirRol` (soporte de CA-3, CA-8, CA-11)
- [x] 1.2 `tests/unit/transiciones.test.ts`: todas las combinaciones de estados (CA-5 a CA-7)
- [x] 1.3 `tests/resolvers/cola-barra.test.ts`: CA-1 a CA-11 con contextos anónimo, cliente, mozo, barista y admin

## 2. Implementación en verde

- [x] 2.1 `src/graphql/autorizacion.ts`
- [x] 2.2 `transicionValida`, `listarPedidos` y `cambiarEstadoPedido` en `pedidos.service.ts`
- [x] 2.3 `Query.pedidos` y `Mutation.cambiarEstadoPedido` (CA-1 a CA-9)
- [x] 2.4 `Mesa.pedidos` con control de rol (CA-10, CA-11)

## 3. Cierre

- [x] 3.1 Baterías en verde y `openspec archive f6-cola-barra`
