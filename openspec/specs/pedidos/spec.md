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
