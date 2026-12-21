# Spec Delta

## ADDED Requirements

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
