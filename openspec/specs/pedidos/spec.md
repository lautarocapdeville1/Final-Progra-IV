# pedidos Specification

## Purpose

Gestiona los pedidos de Cafetería Origen: el cliente los crea (con o sin mesa), cualquiera con el id puede seguirlos y el personal los hace avanzar por sus estados.

SDL involucrado (ya publicado en el esquema):

```graphql
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }
type ItemPedido { producto: Producto! cantidad: Int! subtotal: Int! }
type Mesa { id: ID! numero: Int! pedidos(estado: EstadoPedido): [Pedido!]! }
type Pedido { id: ID! mesa: Mesa estado: EstadoPedido! items: [ItemPedido!]! total: Int! creadoEn: String! }
input ItemPedidoInput { productoId: ID! cantidad: Int! }
input NuevoPedidoInput { mesaId: Int items: [ItemPedidoInput!]! }
type Mutation { crearPedido(input: NuevoPedidoInput!): Pedido! }
```

Errores:

| Situación | extensions.code | message |
|---|---|---|
| Cantidad fuera de 1 a 20 | `BAD_USER_INPUT` | "La cantidad debe estar entre 1 y 20" |
| Menos de 1 o más de 20 ítems | `BAD_USER_INPUT` | "El pedido debe tener entre 1 y 20 ítems." |
| `mesaId` que no existe | `BAD_USER_INPUT` | "La mesa no existe." |
| Producto inexistente, dado de baja o con id inválido | `BAD_USER_INPUT` | "Uno de los productos no existe." |
| Cantidad no entera o campos que no están en el input (por ejemplo `precio`) | `BAD_USER_INPUT` | mensaje de GraphQL |

## Requirements

### Requirement: Crear un pedido (F4)
`crearPedido` SHALL crear el pedido en estado `PENDIENTE` con el total calculado por la API a partir de `calcularPrecio()`, y MUST aceptar `mesaId` opcional y entre 1 y 20 ítems con cantidades enteras entre 1 y 20.

#### Scenario: CA-1 el pedido de ejemplo del TP3
- **DADO (GIVEN)** el catálogo y las mesas iniciales
- **CUANDO (WHEN)** se ejecuta `mutation CrearPedido` con `{ mesaId: 4, items: [{ productoId: "5", cantidad: 2 }, { productoId: "19", cantidad: 1 }] }`
- **ENTONCES (THEN)** se devuelve un pedido con `id`, `estado: PENDIENTE`, `total: 17220` y `mesa { numero: 4 }`

#### Scenario: CA-2 pedido para retirar en la barra
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se crea un pedido sin `mesaId`
- **ENTONCES (THEN)** el pedido se crea con `mesa: null`

#### Scenario: CA-3 ítems con producto y subtotal
- **DADO (GIVEN)** el pedido de CA-1
- **CUANDO (WHEN)** se piden sus `items { producto { nombre } cantidad subtotal }` y su `creadoEn`
- **ENTONCES (THEN)** los ítems son "Espresso Mediano Colombia" × 2 = 14720 y "Muffin de chocolate" × 1 = 2500, y `creadoEn` es una fecha ISO 8601

#### Scenario: CA-4 cantidad fuera de rango
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se crea un pedido con un ítem de cantidad 0 o de cantidad 21
- **ENTONCES (THEN)** la respuesta trae `BAD_USER_INPUT` con el mensaje "La cantidad debe estar entre 1 y 20"

#### Scenario: CA-5 cantidad de ítems fuera de rango
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se crea un pedido sin ítems o con 21 ítems
- **ENTONCES (THEN)** la respuesta trae `BAD_USER_INPUT` con el mensaje "El pedido debe tener entre 1 y 20 ítems."

#### Scenario: CA-6 mesa inexistente
- **DADO (GIVEN)** las mesas 1 a 10
- **CUANDO (WHEN)** se crea un pedido con `mesaId: 99`
- **ENTONCES (THEN)** la respuesta trae `BAD_USER_INPUT` con el mensaje "La mesa no existe."

#### Scenario: CA-7 producto inexistente o dado de baja
- **DADO (GIVEN)** el catálogo inicial y un producto dado de baja
- **CUANDO (WHEN)** se crea un pedido con `productoId` "9999", "abc" o el del producto dado de baja
- **ENTONCES (THEN)** la respuesta trae `BAD_USER_INPUT` con el mensaje "Uno de los productos no existe."

#### Scenario: CA-8 un pedido rechazado no se guarda
- **DADO (GIVEN)** la cantidad de pedidos en la base
- **CUANDO (WHEN)** se rechaza un pedido por cualquiera de los motivos de CA-4 a CA-7
- **ENTONCES (THEN)** la cantidad de pedidos y de ítems en la base no cambia

#### Scenario: CA-9 tipos inválidos
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se envía una cantidad decimal (1.5) o un campo `precio` dentro de un ítem
- **ENTONCES (THEN)** la respuesta trae `BAD_USER_INPUT` y el cliente no puede fijar el precio

#### Scenario: CA-10 el pedido por HTTP con nombre de operación
- **DADO (GIVEN)** el servidor levantado
- **CUANDO (WHEN)** se envía la operación `CrearPedido` del ejemplo por `POST /graphql`
- **ENTONCES (THEN)** la respuesta HTTP 200 es `{ "data": { "crearPedido": { "id": …, "estado": "PENDIENTE", "total": 17220, "mesa": { "numero": 4 } } } }`

### Requirement: Seguir un pedido por id (F5)
`pedido(id)` SHALL devolver el estado, los ítems, el total y la mesa del pedido a cualquiera que conozca el id, sin exigir sesión, y MUST responder `NOT_FOUND` si el pedido no existe.

SDL involucrado (ya publicado en el esquema):

```graphql
type Query {
  pedido(id: ID!): Pedido   # público: conocer el id alcanza
}
```

Errores:

| Situación | extensions.code | message |
|---|---|---|
| El pedido no existe o el id no es un entero positivo | `NOT_FOUND` | "El pedido no existe." |

#### Scenario: CA-1 un cliente anónimo sigue su pedido
- **DADO (GIVEN)** un pedido creado con el ejemplo del TP3 (mesa 4, dos expresos medianos de Colombia y un muffin)
- **CUANDO (WHEN)** un cliente sin sesión consulta `pedido(id)` pidiendo `estado`, `total` y `items { producto { nombre } cantidad subtotal }`
- **ENTONCES (THEN)** recibe `estado: PENDIENTE`, `total: 17220` y los dos ítems con sus subtotales

#### Scenario: CA-2 el estado refleja el avance del pedido
- **DADO (GIVEN)** un pedido que la barra pasó a listo
- **CUANDO (WHEN)** se consulta `pedido(id) { estado }`
- **ENTONCES (THEN)** el estado es `LISTO`

#### Scenario: CA-3 la mesa del pedido
- **DADO (GIVEN)** un pedido de la mesa 4 y otro para retirar en la barra
- **CUANDO (WHEN)** se consulta `pedido(id) { mesa { numero } }` de cada uno
- **ENTONCES (THEN)** el primero trae `mesa { numero: 4 }` y el segundo `mesa: null`

#### Scenario: CA-4 pedido inexistente o id inválido
- **DADO (GIVEN)** la base con pedidos
- **CUANDO (WHEN)** se consulta `pedido(id: "999999")` o `pedido(id: "abc")`
- **ENTONCES (THEN)** la respuesta trae `errors[0].extensions.code = NOT_FOUND` con el mensaje "El pedido no existe." y `data.pedido` es `null`

#### Scenario: CA-5 sólo con pedir los campos necesarios
- **DADO (GIVEN)** un pedido existente
- **CUANDO (WHEN)** se consulta sólo `pedido(id) { estado }`
- **ENTONCES (THEN)** la respuesta trae únicamente `estado` (sin ítems, total ni mesa)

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

### Requirement: Sin consultas N+1 (F10)
Una consulta de pedidos con sus relaciones MUST hacer una cantidad de consultas SQL que no crece con la cantidad de pedidos, ítems o mesas: una por cada nivel de la relación, agrupando con DataLoader dentro de la misma petición.

```graphql
query ColaCompleta {
  pedidos { id mesa { numero } items { cantidad subtotal producto { nombre precio } } }
}
```

#### Scenario: CA-1 veinte pedidos en cuatro consultas
- **DADO (GIVEN)** 20 pedidos de distintas mesas con 3 ítems cada uno
- **CUANDO (WHEN)** la barista pide por `POST /graphql` los pedidos con su mesa y sus ítems con producto
- **ENTONCES (THEN)** la petición hace como máximo 4 consultas SQL (pedidos, mesas, ítems y productos)

#### Scenario: CA-2 los datos agrupados son correctos
- **DADO (GIVEN)** los 20 pedidos de CA-1
- **CUANDO (WHEN)** se comparan con lo guardado en la base
- **ENTONCES (THEN)** cada pedido trae exactamente sus ítems, en orden, con el producto y la mesa que le corresponden

#### Scenario: CA-3 pedidos de las mesas sin N+1
- **DADO (GIVEN)** 20 pedidos repartidos en 10 mesas
- **CUANDO (WHEN)** la barista pide `pedidos { mesa { pedidos(estado: PENDIENTE) { id } } }`
- **ENTONCES (THEN)** la petición hace como máximo 3 consultas SQL y cada mesa trae sólo sus pedidos pendientes

#### Scenario: CA-4 los loaders son de cada petición
- **DADO (GIVEN)** dos peticiones seguidas
- **CUANDO (WHEN)** entre una y otra cambia el estado de un pedido
- **ENTONCES (THEN)** cada contexto tiene sus propios loaders y la segunda petición ve el estado nuevo (no hay caché compartida entre usuarios ni entre peticiones)
