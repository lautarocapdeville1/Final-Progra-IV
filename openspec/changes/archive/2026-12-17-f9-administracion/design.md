# Design

## Context

`usuarios.service` ya lista usuarios sin el hash y actualiza con lista blanca de campos. `reportes.service` tiene reportes por variedad sin fechas. La ruta REST `probar-conexion` valida el host con una lista blanca local y usa `execFile` (sin shell).

## Goals / Non-Goals

**Goals:** las cuatro operaciones con `exigirRol(ctx, ['admin'])`, sin auto-cambio de rol, reporte con fechas y ping seguro.

**Non-Goals:** directiva `@auth`, reportes con otros cortes, cambiar la salida de la ruta REST.

## Decisions

- **Resolvers** en `src/graphql/resolvers/admin.ts`, cada uno empieza con `exigirRol(contexto, ['admin'])`.
- **cambiarRol**: `idEntero(usuarioId)`; si coincide con `contexto.usuario.id` → `FORBIDDEN` (antes de consultar la base); `usuarios.actualizar(id, { rol })` y `NOT_FOUND` si devuelve `null`. El rol llega ya traducido por el enum (`'mozo'`).
- **reportePorOrigen**: Zod valida el formato `^\d{4}-\d{2}-\d{2}$` y que sea una fecha real (`2026-02-30` no). `reportes.porOrigen({ desde, hasta })` con un SQL fijo: `($1::date IS NULL OR p.creado_en >= $1::date) AND ($2::date IS NULL OR p.creado_en < $2::date + 1)`, `p.estado <> 'cancelado'`, `pr.variedad IS NOT NULL`, `GROUP BY pr.variedad ORDER BY pr.variedad`. Los totales se convierten a enteros en el resolver.
- **probarConexion**: `src/services/conexion.service.ts` exporta `HOSTS_PERMITIDOS` y `red.ping(host)`, que usa `execFile('ping', ['-c', '1', '-W', '2', host])` (sin shell, el host es un solo argumento). `probar(host)` valida contra la lista blanca (`ErrorDeNegocio('entrada', 'Host no permitido.')`) antes de llamar a `red.ping`. `red` es un objeto para poder reemplazar el ping en los tests sin red.
- La ruta REST importa `HOSTS_PERMITIDOS` del servicio: hay una sola lista blanca.

## Risks / Trade-offs

- `ping` necesita el binario en el contenedor (node:22-alpine lo trae con busybox). Si no está, `red.ping` devuelve `false`.
- El reporte agrupa por la variedad actual del producto; si se cambiara el origen de un producto, los pedidos viejos se contarían con el nuevo origen.
