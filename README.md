# ☕ Cafetería Origen: API GraphQL

Trabajo práctico final de Programación IV (TUP, UTN FRBB). La web de la cafetería de Valentina pasa de una API REST a una API GraphQL, sin perder las correcciones de seguridad del TP4.

- **Servidor:** Node 22, TypeScript estricto, Express 4, Apollo Server 4 y PostgreSQL 16.
- **Esquema:** [`src/graphql/schema.graphql`](src/graphql/schema.graphql) es la única fuente de verdad; los tipos se generan con GraphQL Code Generator.
- **SDD:** usamos **[OpenSpec](https://github.com/Fission-AI/OpenSpec)** como única herramienta. Las especificaciones están en [`openspec/`](openspec/).
- **Video:** _PENDIENTE: pegar el link_

| Documento | Contenido |
|---|---|
| [`SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md) | Una reflexión por cada falla de la 25 a la 32 |
| [`REST-VS-GRAPHQL.md`](REST-VS-GRAPHQL.md) | Qué ganamos y qué perdimos con la migración |
| [`AGENTS.md`](AGENTS.md) | Reglas para los agentes de IA |
| [`USO-DE-IA.md`](USO-DE-IA.md) y [`docs/sesiones/`](docs/sesiones/) | Bitácora y sesiones exportadas |

## Levantar el proyecto

Hace falta Docker Desktop (o Docker Engine con Compose v2).

```bash
cp .env.example .env      # en PowerShell: Copy-Item .env.example .env
docker compose up -d --build
```

Antes de usarlo fuera de una máquina local, cambiá `SESSION_SECRET` en el `.env` por un valor largo y aleatorio.

| Qué | Dónde |
|---|---|
| Sitio web | http://localhost:8080 |
| Cola de la barra | http://localhost:8080/barra.html |
| Panel de administración | http://localhost:8080/admin.html |
| API GraphQL | `POST http://localhost:8080/graphql` |
| Healthcheck | http://localhost:8080/api/salud |

Si algo no levanta:

- **El puerto 8080 está ocupado:** cambiá `APP_PORT` en el `.env`.
- **El nombre `origen_db` u `origen_app` ya está en uso:** son los contenedores del TP4. Se quitan con `docker rm -f origen_app origen_db`, sin perder los datos del volumen.
- **La base es de una versión anterior:** el esquema sólo se crea con el volumen vacío. `docker compose down -v` borra la base y el próximo `up` la crea de nuevo.

### Usuarios de ejemplo

Son sólo para desarrollo local. En la base las contraseñas se guardan hasheadas con bcrypt.

| Usuario | Contraseña | Rol |
|---|---|---|
| `valentina` | `origen2024` | ADMIN |
| `barista` | `cafe123` | BARISTA |
| `mozo` | `mozo123` | MOZO |
| `cliente` | `cliente` | CLIENTE |

## Tests

Para correrlos fuera de Docker, primero instalá las dependencias con `npm ci`.

| Comando | Qué corre | ¿Docker? |
|---|---|---|
| `npm test` | Unitarios, resolvers e integración HTTP (Vitest y Supertest), con PGlite en memoria | No |
| `npm run test:e2e` | Recorridos del cliente y de la barista en un navegador real (Playwright) | No |
| `docker compose exec app npm run test:seguridad` | Batería de seguridad | Sí |
| `npm run check:security` | Checklist estático de seguridad | No |
| `npm run typecheck` | `tsc --noEmit` | No |
| `npm run codegen:check` | Comprueba que los tipos generados estén al día con el esquema | No |

Cada nivel por separado:

```bash
npx vitest run tests/unit
npx vitest run tests/resolvers
npx vitest run tests/integracion
```

La primera vez, los E2E necesitan el navegador: `npx playwright install chromium`. Playwright levanta solo la API con `NODE_ENV=test`, y antes de cada test usa las mutaciones `resetear` y `sembrar`, que no existen en el esquema de producción.

## La API

Toda la API vive en `POST /graphql`. Hay dos rutas REST: `GET /api/salud`, para el healthcheck de Docker, y `POST /api/admin/imagenes`, para subir imágenes desde el panel.

La sesión viaja en una cookie `HttpOnly`. Un error esperado llega en `errors`, con un mensaje apto para mostrar y uno de estos códigos en `extensions.code`:

| Código | Cuándo |
|---|---|
| `BAD_USER_INPUT` | La entrada es inválida |
| `NOT_FOUND` | El recurso pedido por id no existe |
| `UNAUTHENTICATED` | Hace falta iniciar sesión |
| `FORBIDDEN` | El rol no alcanza |
| `TOO_MANY_REQUESTS` | Se superó un límite de intentos o de costo |
| `INTERNAL_SERVER_ERROR` | Error no previsto, siempre con un mensaje genérico |

### Un ejemplo de cada operación

Debajo de cada operación están sus variables, si las lleva.

#### `productos`

Público.

```graphql
query Menu($filtro: FiltroProductos) {
  productos(filtro: $filtro) { id nombre precio }
}
```

```json
{"filtro": {"tipo": "EXPRESO", "origen": "Colombia", "precioMax": 8000}}
```

#### `producto`

Público.

```graphql
query DetalleProducto($id: ID!) {
  producto(id: $id) { nombre tamanio gramosCafe precio variedad { nombre descripcion } }
}
```

```json
{"id": "5"}
```

#### `crearPedido`

Público.

```graphql
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
```

```json
{"input": {"mesaId": 4, "items": [{"productoId": "5", "cantidad": 2}, {"productoId": "19", "cantidad": 1}]}}
```

#### `pedido`

Público: alcanza con conocer el id.

```graphql
query SeguirPedido($id: ID!) {
  pedido(id: $id) { estado total items { cantidad subtotal producto { nombre } } }
}
```

```json
{"id": "1"}
```

#### `resenas`

Público.

```graphql
query Resenas {
  resenas { autor texto puntaje creadaEn }
}
```

#### `login`

Público.

```graphql
mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }
}
```

```json
{"usuario": "valentina", "contrasena": "origen2024"}
```

#### `yo`

Público: `null` si no hay sesión.

```graphql
query Yo {
  yo { usuario rol }
}
```

#### `crearResena`

Con sesión.

```graphql
mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje }
}
```

```json
{"texto": "El mejor espresso del barrio.", "puntaje": 5}
```

#### `pedidos`

BARISTA, MOZO, ADMIN.

```graphql
query ColaDeLaBarra {
  pendientes: pedidos(estado: PENDIENTE) { ...EnCola }
  enPreparacion: pedidos(estado: EN_PREPARACION) { ...EnCola }
}

fragment EnCola on Pedido {
  id
  estado
  mesa { numero }
  items { cantidad producto { nombre } }
}
```

#### `cambiarEstadoPedido`

BARISTA, ADMIN.

```graphql
mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}
```

```json
{"id": "1", "estado": "EN_PREPARACION"}
```

#### `reportePorOrigen`

ADMIN.

```graphql
query ReportePorOrigen($desde: String, $hasta: String) {
  reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado }
}
```

```json
{"desde": "2026-12-01", "hasta": "2026-12-31"}
```

#### `usuarios`

ADMIN.

```graphql
query Usuarios {
  usuarios { id usuario rol }
}
```

#### `cambiarRol`

ADMIN, nunca sobre sí mismo.

```graphql
mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {
  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }
}
```

```json
{"usuarioId": "3", "rol": "BARISTA"}
```

#### `probarConexion`

ADMIN, sólo hosts de la lista blanca.

```graphql
mutation ProbarConexion($host: String!) {
  probarConexion(host: $host)
}
```

```json
{"host": "db"}
```

#### `logout`

Con sesión.

```graphql
mutation Logout {
  logout
}
```

### Esquema final

```graphql
enum TipoProducto {
  EXPRESO
  FILTRADO
  PASTELERIA
}

enum EstadoPedido {
  PENDIENTE
  EN_PREPARACION
  LISTO
  ENTREGADO
  CANCELADO
}

enum Rol {
  ADMIN
  BARISTA
  MOZO
  CLIENTE
}

"Origen del café (Brasil, Colombia, Etiopía) con sus notas de cata."
type Variedad {
  nombre: String!
  descripcion: String!
}

type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  "Resultado de calcularPrecio(), en pesos."
  precio: Int!
}

type ItemPedido {
  producto: Producto!
  cantidad: Int!
  subtotal: Int!
}

type Mesa {
  id: ID!
  numero: Int!
  "Pedidos de la mesa. Sólo para el personal (BARISTA, MOZO, ADMIN)."
  pedidos(estado: EstadoPedido): [Pedido!]!
}

type Pedido {
  id: ID!
  "null = para retirar en la barra."
  mesa: Mesa
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  "Fecha de creación en ISO 8601."
  creadoEn: String!
}

type Resena {
  id: ID!
  autor: String!
  texto: String!
  puntaje: Int!
  creadaEn: String!
}

type Usuario {
  id: ID!
  usuario: String!
  rol: Rol!
}

type ReporteOrigen {
  origen: String!
  unidades: Int!
  facturado: Int!
}

input FiltroProductos {
  tipo: TipoProducto
  origen: String
  texto: String
  precioMax: Int
}

input ItemPedidoInput {
  productoId: ID!
  cantidad: Int!
}

input NuevoPedidoInput {
  "Opcional: sin mesa, el pedido es para retirar en la barra."
  mesaId: Int
  items: [ItemPedidoInput!]!
}

type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  "null si el producto no existe."
  producto(id: ID!): Producto
  "Público: conocer el id alcanza para seguir el pedido."
  pedido(id: ID!): Pedido
  "BARISTA, MOZO, ADMIN."
  pedidos(mesaId: Int, estado: EstadoPedido): [Pedido!]!
  resenas: [Resena!]!
  "ADMIN. Fechas en ISO 8601 (AAAA-MM-DD)."
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!
  "ADMIN."
  usuarios: [Usuario!]!
  "Usuario de la sesión actual, o null."
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  "BARISTA, ADMIN."
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!
  "Requiere sesión."
  crearResena(texto: String!, puntaje: Int!): Resena!
  "ADMIN. Nadie puede cambiarse su propio rol."
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!
  "ADMIN. El host se valida contra una lista blanca."
  probarConexion(host: String!): Boolean!
}
```

## Estructura

```
src/
├── app.ts               # Express, cabeceras de seguridad y rutas
├── graphql/
│   ├── schema.graphql   # el contrato
│   ├── resolvers/       # un archivo por tipo
│   ├── contexto.ts      # usuario de la sesión y loaders
│   ├── loaders.ts       # DataLoader, para evitar el N+1
│   └── seguridad.ts     # límites y formatError
├── services/            # reglas de negocio y SQL parametrizado
├── middleware/          # sesión y errores
└── public/              # sitio, panel y cola de la barra
tests/
├── unit/                # validaciones, transiciones, roles, formatError
├── resolvers/           # executeOperation con cada rol
├── integracion/         # Supertest contra POST /graphql
└── e2e/                 # Playwright
openspec/                # especificaciones
docker/initdb/           # esquema SQL y usuario con permisos mínimos
```

## Flujo de trabajo

Una rama por funcionalidad, integrada con un Pull Request que revisa otro integrante. Los commits siguen Conventional Commits y este orden: `spec:` → `test: … (rojo)` → `feat: … (verde)` → `refactor:`.