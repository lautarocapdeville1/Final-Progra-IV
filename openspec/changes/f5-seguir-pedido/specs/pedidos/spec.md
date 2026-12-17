# Spec Delta

## ADDED Requirements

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
