# Design

## Context

Hoy `Pedido.mesa`, `Pedido.items` e `ItemPedido.producto` consultan la base una vez por objeto. `catalogo.obtenerVarios(ids)` ya trae productos por lote (F4). `db.cantidadDeConsultas()` cuenta las consultas ejecutadas (TPFINAL-29).

## Goals / Non-Goals

**Goals:** una consulta por nivel de relación y por petición; loaders aislados por petición.

**Non-Goals:** caché global, `pedidos` paginado, persisted queries.

## Decisions

- **Loaders** (`src/graphql/loaders.ts`, `crearLoaders()`):
  - `producto: DataLoader<number, ProductoConPrecio | null>` → `catalogo.obtenerVarios(ids)`.
  - `mesa: DataLoader<number, Mesa | null>` → `mesas.obtenerVarias(ids)`.
  - `itemsDePedido: DataLoader<number, PedidoItem[]>` → `pedidos.itemsDeVarios(ids)` (una consulta, agrupada por `pedido_id`, orden por id de ítem).
  - `pedidosDeMesa: DataLoader<{ mesaId, estado }, Pedido[], string>` con `cacheKeyFn` `mesaId|estado`: agrupa las claves por estado y hace una consulta por estado distinto (`mesa_id = ANY($1) AND ($2::text IS NULL OR estado = $2)`).
  - Cada batch devuelve los resultados en el mismo orden que las claves (requisito de DataLoader).
- **Contexto**: `crearContexto` crea loaders nuevos en cada petición (la caché de DataLoader vive lo que dura la petición, así no se filtran datos de un usuario a otro ni se sirven datos viejos).
- **Autorización antes del loader**: `Mesa.pedidos` llama a `exigirRol` antes de `load()`, así un anónimo no dispara la consulta.
- **Test**: el test de integración levanta una sesión de barista, toma `db.cantidadDeConsultas()` antes y después de la petición y compara.

## Risks / Trade-offs

- `ANY($1::int[])` con listas grandes sigue siendo una consulta; los límites de costo de la falla 28 acotan cuánto se puede pedir.
- DataLoader agrupa por tick del event loop; los resolvers no deben `await`ear en serie antes de llamar a `load()`.
