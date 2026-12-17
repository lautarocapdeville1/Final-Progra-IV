# Proposal

## Why

El panel de Valentina necesita administrar usuarios, ver un reporte que cruce origen y fecha, y probar la conexión con el proveedor (F9). Son operaciones sólo para ADMIN; en el TP4 la autorización de estas rutas fue una de las fallas (18 y 19), así que se controla en cada resolver.

## What Changes

- `usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion` exigen el rol ADMIN.
- `cambiarRol` no permite que un usuario se cambie su propio rol (falla 19).
- `reportePorOrigen(desde, hasta)` agrupa unidades y facturado por origen del café, con fechas opcionales en formato AAAA-MM-DD; excluye los pedidos cancelados.
- `probarConexion(host)` valida el host contra la lista blanca y hace `ping` sin shell (falla 20); devuelve si respondió.
- La lista blanca de hosts pasa a `conexion.service` y la usan la ruta REST y GraphQL.

Fuera de alcance: alta y baja de usuarios, cambio de contraseña por GraphQL, ABM de productos.

## Capabilities

### New Capabilities
- `administracion`: operaciones del panel de administración (usuarios y roles, reporte por origen, prueba de conexión).

### Modified Capabilities

## Impact

- Código: `src/graphql/resolvers/admin.ts`, `src/graphql/validacion.ts`, `src/services/reportes.service.ts` (`porOrigen`), `src/services/conexion.service.ts`, `src/routes/admin.routes.ts` (usa la lista blanca del servicio).
- Tests: `tests/resolvers/administracion.test.ts`.
