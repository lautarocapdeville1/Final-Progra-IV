# Spec Delta

## ADDED Requirements

### Requirement: Cola de pedidos del personal (F6)
`pedidos(mesaId, estado)` SHALL devolver los pedidos que cumplen los filtros, del más viejo al más nuevo, y MUST estar reservada a los roles BARISTA, MOZO y ADMIN.

```graphql
type Query { pedidos(mesaId: Int, estado: EstadoPedido): [Pedido!]! }   # BARISTA, MOZO, ADMIN
```

| Situación | extensions.code | message |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | "Necesitás iniciar sesión." |
| Rol CLIENTE | `FORBIDDEN` | "No tenés permisos para esta operación." |

#### Scenario: CA-1 la barista ve la cola en orden
- **DADO (GIVEN)** tres pedidos pendientes creados uno después del otro y uno listo
- **CUANDO (WHEN)** la barista consulta `pedidos(estado: PENDIENTE)`
- **ENTONCES (THEN)** recibe sólo los tres pendientes, del más viejo al más nuevo

#### Scenario: CA-2 filtro por mesa
- **DADO (GIVEN)** pedidos de las mesas 2 y 7
- **CUANDO (WHEN)** el mozo consulta `pedidos(mesaId: 7)`
- **ENTONCES (THEN)** todos los pedidos devueltos son de la mesa 7

#### Scenario: CA-3 sólo el personal ve la cola
- **DADO (GIVEN)** pedidos en la base
- **CUANDO (WHEN)** consultan `pedidos` un anónimo, un cliente, un mozo y un admin
- **ENTONCES (THEN)** el anónimo recibe `UNAUTHENTICATED`, el cliente `FORBIDDEN`, y el mozo y el admin la lista

#### Scenario: CA-4 la cola de la barra en una sola consulta
- **DADO (GIVEN)** pedidos pendientes y en preparación con ítems y mesa
- **CUANDO (WHEN)** la barista pide `pendientes: pedidos(estado: PENDIENTE)` y `enPreparacion: pedidos(estado: EN_PREPARACION)` con `items` y `mesa` en una sola operación
- **ENTONCES (THEN)** recibe las dos listas completas sin errores

### Requirement: Cambiar el estado de un pedido (F6)
`cambiarEstadoPedido(id, estado)` SHALL aplicar sólo las transiciones `PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO` y `PENDIENTE → CANCELADO`, MUST estar reservada a BARISTA y ADMIN y MUST dejar el pedido sin cambios ante una transición inválida.

```graphql
type Mutation { cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! }   # BARISTA, ADMIN
```

Errores: transición inválida → `BAD_USER_INPUT`; pedido inexistente → `NOT_FOUND`; sin sesión → `UNAUTHENTICATED`; CLIENTE o MOZO → `FORBIDDEN`.

#### Scenario: CA-5 la barista avanza un pedido hasta entregarlo
- **DADO (GIVEN)** un pedido `PENDIENTE`
- **CUANDO (WHEN)** la barista lo pasa a `EN_PREPARACION`, después a `LISTO` y después a `ENTREGADO`
- **ENTONCES (THEN)** cada paso devuelve el pedido con el estado nuevo

#### Scenario: CA-6 cancelar un pedido pendiente
- **DADO (GIVEN)** un pedido `PENDIENTE`
- **CUANDO (WHEN)** el admin lo pasa a `CANCELADO`
- **ENTONCES (THEN)** el pedido queda `CANCELADO`

#### Scenario: CA-7 transiciones inválidas
- **DADO (GIVEN)** pedidos en distintos estados
- **CUANDO (WHEN)** la barista intenta `PENDIENTE → LISTO`, `EN_PREPARACION → CANCELADO`, `ENTREGADO → PENDIENTE` o `LISTO → LISTO`
- **ENTONCES (THEN)** recibe `BAD_USER_INPUT` con el mensaje "No se puede pasar un pedido de <actual> a <pedido>." y el estado del pedido no cambia

#### Scenario: CA-8 sólo barista y admin cambian estados
- **DADO (GIVEN)** un pedido `PENDIENTE`
- **CUANDO (WHEN)** intentan cambiarlo un anónimo, un cliente y un mozo
- **ENTONCES (THEN)** reciben `UNAUTHENTICATED`, `FORBIDDEN` y `FORBIDDEN`, y el pedido sigue `PENDIENTE`

#### Scenario: CA-9 pedido inexistente
- **DADO (GIVEN)** una barista logueada
- **CUANDO (WHEN)** cambia el estado del pedido "999999"
- **ENTONCES (THEN)** recibe `NOT_FOUND` con el mensaje "El pedido no existe."

### Requirement: Pedidos de una mesa por rol (F6, falla 30)
`Mesa.pedidos(estado)` SHALL devolver los pedidos de esa mesa sólo a BARISTA, MOZO o ADMIN, y MUST controlar el rol en el resolver del campo, aunque se llegue desde una query pública.

#### Scenario: CA-10 el personal ve los pedidos de la mesa
- **DADO (GIVEN)** dos pedidos de la mesa 3, uno pendiente y uno listo
- **CUANDO (WHEN)** el mozo consulta `pedido(id) { mesa { pedidos(estado: LISTO) { id } } }` de uno de ellos
- **ENTONCES (THEN)** recibe sólo el pedido listo de la mesa 3

#### Scenario: CA-11 una query pública no llega a pedidos ajenos
- **DADO (GIVEN)** un pedido de la mesa 3
- **CUANDO (WHEN)** un anónimo consulta `pedido(id) { estado mesa { numero pedidos { id total } } }`
- **ENTONCES (THEN)** recibe `UNAUTHENTICATED` en `pedido.mesa.pedidos` y ningún dato de otros pedidos
