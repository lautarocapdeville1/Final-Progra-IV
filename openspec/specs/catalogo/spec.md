# catalogo Specification

## Purpose

Permite consultar el menú de Cafetería Origen con filtros y obtener el precio de cada producto calculado por el dominio, para que cada pantalla pida sólo los campos que necesita.

SDL involucrado (ya publicado en el esquema):

```graphql
enum TipoProducto { EXPRESO FILTRADO PASTELERIA }
type Variedad { nombre: String! descripcion: String! }
type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  precio: Int!   # resultado de calcularPrecio(), en pesos
}
input FiltroProductos { tipo: TipoProducto origen: String texto: String precioMax: Int }
type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  producto(id: ID!): Producto
}
```

Errores:

| Situación | extensions.code | message |
|---|---|---|
| `filtro.texto` con más de 100 caracteres | `BAD_USER_INPUT` | "El texto de búsqueda no puede superar los 100 caracteres." |
| `filtro.origen` con más de 50 caracteres | `BAD_USER_INPUT` | "El origen no puede superar los 50 caracteres." |
| `filtro.precioMax` negativo | `BAD_USER_INPUT` | "El precio máximo no puede ser negativo." |
| `producto(id)` inexistente, no numérico o dado de baja | sin error | `data.producto = null` |

## Requirements

### Requirement: Listado del catálogo con filtros (F2)
`productos(filtro)` SHALL devolver los productos activos y MUST aplicar cada filtro presente (tipo, origen, texto en nombre o descripción sin distinguir mayúsculas, precio máximo) usando siempre consultas parametrizadas.

#### Scenario: CA-1 sin filtro devuelve todo el menú
- **DADO (GIVEN)** el catálogo inicial de 20 productos
- **CUANDO (WHEN)** se consulta `productos` sin filtro
- **ENTONCES (THEN)** se devuelven los 20 productos con su `nombre` y su `tipo`

#### Scenario: CA-2 filtro por tipo
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { tipo: PASTELERIA })`
- **ENTONCES (THEN)** se devuelven sólo "Muffin de chocolate" y "Porción de torta selva negra"

#### Scenario: CA-3 filtro por origen
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { origen: "Colombia" })`
- **ENTONCES (THEN)** se devuelven los 6 cafés de Colombia y cada uno trae `variedad { nombre: "Colombia" }` con su descripción de notas de cata

#### Scenario: CA-4 filtro por texto
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { texto: "SELVA" })`
- **ENTONCES (THEN)** se devuelve sólo "Porción de torta selva negra"

#### Scenario: CA-5 filtro por precio máximo
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { precioMax: 4100 })`
- **ENTONCES (THEN)** se devuelven sólo "Filtrado Pocillo Brasil" ($4.040) y "Muffin de chocolate" ($2.500)

#### Scenario: CA-6 filtros combinados
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { tipo: FILTRADO, origen: "Etiopía", precioMax: 6000 })`
- **ENTONCES (THEN)** se devuelve sólo "Filtrado Pocillo Etiopía"

#### Scenario: CA-7 un texto con SQL no altera la consulta
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `productos(filtro: { texto: "' OR 1=1 --" })`
- **ENTONCES (THEN)** la respuesta es una lista vacía y no hay errores

#### Scenario: CA-8 filtros inválidos
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta con un `texto` de 101 caracteres, con un `origen` de 51 caracteres o con `precioMax: -1`
- **ENTONCES (THEN)** la respuesta trae `errors[0].extensions.code = BAD_USER_INPUT` con el mensaje correspondiente y el mensaje no repite el valor recibido

#### Scenario: CA-9 los productos dados de baja no aparecen
- **DADO (GIVEN)** un producto desactivado desde el panel
- **CUANDO (WHEN)** se consulta `productos` y `producto(id)` con su id
- **ENTONCES (THEN)** no aparece en el listado y `producto` devuelve `null`

### Requirement: Producto por id (F2)
`producto(id)` SHALL devolver el producto activo con ese id y MUST devolver `null`, sin error, si no existe.

#### Scenario: CA-10 producto existente
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `producto(id: "5")`
- **ENTONCES (THEN)** se devuelve "Espresso Mediano Colombia" con `tipo: EXPRESO`, `tamanio: "Mediano"`, `gramosCafe: 27` y `variedad.nombre: "Colombia"`

#### Scenario: CA-11 producto inexistente
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta `producto(id: "9999")` o `producto(id: "abc")`
- **ENTONCES (THEN)** `data.producto` es `null` y no hay `errors`

#### Scenario: CA-12 la pastelería no tiene datos de café
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta el "Muffin de chocolate"
- **ENTONCES (THEN)** `tipo` es `PASTELERIA` y `tamanio`, `gramosCafe` y `variedad` son `null`

### Requirement: Precio del dominio (F3)
`Producto.precio` SHALL ser el resultado de `calcularPrecio()` (gramos × precio por gramo + precio base), en pesos enteros, calculado en el servidor a partir de los datos de la base.

#### Scenario: CA-13 precio del expreso mediano de Colombia
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consulta el `precio` del producto 5 (Espresso Mediano Colombia)
- **ENTONCES (THEN)** el precio es 7360 (27 g × $180 + $2.500)

#### Scenario: CA-14 el precio sigue a los datos de la base
- **DADO (GIVEN)** que en la base el precio base del Muffin de chocolate cambia a $3.000
- **CUANDO (WHEN)** se consulta su `precio`
- **ENTONCES (THEN)** el precio es 3000, sin ningún cambio en la API

#### Scenario: CA-15 todos los precios coinciden con calcularPrecio
- **DADO (GIVEN)** el catálogo inicial
- **CUANDO (WHEN)** se consultan todos los productos con su `precio`
- **ENTONCES (THEN)** cada precio es igual a `calcularPrecio()` aplicado al producto del catálogo con el mismo nombre
