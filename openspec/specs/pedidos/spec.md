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
