# Spec Delta

## ADDED Requirements

### Requirement: Paginación de las listas (falla 28)
`productos`, `pedidos`, `resenas`, `usuarios` y `Mesa.pedidos` SHALL aceptar `limite` (por defecto 20, de 1 a 50) y `desplazamiento` (por defecto 0, no negativo) y MUST devolver como máximo `limite` elementos.

```graphql
type Query {
  productos(filtro: FiltroProductos, limite: Int = 20, desplazamiento: Int = 0): [Producto!]!
  pedidos(mesaId: Int, estado: EstadoPedido, limite: Int = 20, desplazamiento: Int = 0): [Pedido!]!
  resenas(limite: Int = 20, desplazamiento: Int = 0): [Resena!]!
  usuarios(limite: Int = 20, desplazamiento: Int = 0): [Usuario!]!
}
type Mesa { pedidos(estado: EstadoPedido, limite: Int = 20, desplazamiento: Int = 0): [Pedido!]! }
```

Errores: `limite` fuera de 1 a 50 → `BAD_USER_INPUT` "El límite debe estar entre 1 y 50."; `desplazamiento` negativo → `BAD_USER_INPUT` "El desplazamiento no puede ser negativo.".

#### Scenario: CA-7 limite y desplazamiento recortan la lista
- **DADO (GIVEN)** el catálogo de 20 productos
- **CUANDO (WHEN)** se pide `productos(limite: 5)` y `productos(limite: 5, desplazamiento: 18)`
- **ENTONCES (THEN)** la primera devuelve 5 productos y la segunda devuelve 2

#### Scenario: CA-8 sin argumentos se devuelven como máximo 20
- **DADO (GIVEN)** 25 reseñas guardadas
- **CUANDO (WHEN)** se pide `resenas { id }` sin argumentos
- **ENTONCES (THEN)** la respuesta trae exactamente 20 reseñas

#### Scenario: CA-9 argumentos de paginación inválidos
- **DADO (GIVEN)** una consulta de `productos`
- **CUANDO (WHEN)** se usa `limite: 0`, `limite: 51` o `desplazamiento: -1`
- **ENTONCES (THEN)** la respuesta es `BAD_USER_INPUT` con el mensaje que corresponde y sin `data` de la lista

### Requirement: Límite de costo (falla 28)
La API MUST rechazar, antes de ejecutar, las operaciones cuyo costo estático supere 3000. Cada campo cuesta 1 y los campos lista multiplican el costo de sus hijos por su `limite` (20 si no se indica, 50 si es una variable).

Errores: costo excedido → `GRAPHQL_VALIDATION_FAILED` con "La operación supera el costo máximo permitido.".

#### Scenario: CA-10 una operación pesada pasa con el límite por defecto y se rechaza con 50
- **DADO (GIVEN)** `pedidos { id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre precio } } }` (costo 2141)
- **CUANDO (WHEN)** se ejecuta tal cual, con `limite: 50` (costo 5351), con el `limite` en una variable y con el cuerpo escondido en un fragmento y `limite: 50`
- **ENTONCES (THEN)** la primera se ejecuta y las otras tres responden `GRAPHQL_VALIDATION_FAILED` con "La operación supera el costo máximo permitido." sin ejecutar ningún resolver