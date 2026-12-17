# administracion Specification

## Purpose

Reúne las operaciones del panel de administración de Cafetería Origen, todas reservadas al rol ADMIN y controladas en cada resolver.

## Requirements

### Requirement: Sólo ADMIN (F9)
`usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion` MUST exigir sesión con rol ADMIN.

```graphql
type Query { usuarios: [Usuario!]! reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]! }
type Mutation { cambiarRol(usuarioId: ID!, rol: Rol!): Usuario! probarConexion(host: String!): Boolean! }
```

#### Scenario: CA-1 cada operación rechaza a quien no es admin
- **DADO (GIVEN)** un anónimo, un cliente, un mozo y una barista
- **CUANDO (WHEN)** cada uno ejecuta `usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion`
- **ENTONCES (THEN)** el anónimo recibe `UNAUTHENTICATED` y los demás `FORBIDDEN`, y nada cambia

#### Scenario: CA-2 el admin lista los usuarios
- **DADO (GIVEN)** los usuarios iniciales
- **CUANDO (WHEN)** Valentina (ADMIN) consulta `usuarios { usuario rol }`
- **ENTONCES (THEN)** recibe los cuatro usuarios con su rol y ningún dato de contraseña

### Requirement: Cambiar el rol de un usuario (F9, falla 19)
`cambiarRol(usuarioId, rol)` SHALL cambiar el rol de otro usuario y MUST impedir que un usuario cambie su propio rol.

Errores: el propio rol → `FORBIDDEN` "No podés cambiar tu propio rol."; usuario inexistente o id inválido → `NOT_FOUND` "El usuario no existe.".

#### Scenario: CA-3 el admin cambia el rol de otro usuario
- **DADO (GIVEN)** el usuario `cliente` con rol CLIENTE
- **CUANDO (WHEN)** el admin ejecuta `cambiarRol(usuarioId: <id de cliente>, rol: MOZO)`
- **ENTONCES (THEN)** recibe `{ usuario: "cliente", rol: MOZO }` y el rol queda guardado

#### Scenario: CA-4 nadie se cambia su propio rol
- **DADO (GIVEN)** el admin logueado
- **CUANDO (WHEN)** ejecuta `cambiarRol` con su propio id
- **ENTONCES (THEN)** recibe `FORBIDDEN` con "No podés cambiar tu propio rol." y su rol no cambia

#### Scenario: CA-5 usuario inexistente
- **DADO (GIVEN)** el admin logueado
- **CUANDO (WHEN)** ejecuta `cambiarRol(usuarioId: "999999", rol: ADMIN)` o con `usuarioId: "abc"`
- **ENTONCES (THEN)** recibe `NOT_FOUND` con "El usuario no existe."

### Requirement: Reporte por origen (F9)
`reportePorOrigen(desde, hasta)` SHALL devolver, por cada origen del café, las unidades vendidas y lo facturado en los pedidos no cancelados creados entre `desde` y `hasta` inclusive (fechas AAAA-MM-DD, opcionales).

Errores: fecha con otro formato o inexistente → `BAD_USER_INPUT` "Las fechas tienen que tener el formato AAAA-MM-DD."; `desde` posterior a `hasta` → `BAD_USER_INPUT` "La fecha desde no puede ser posterior a hasta.".

#### Scenario: CA-6 reporte sin fechas
- **DADO (GIVEN)** un pedido de 2 expresos medianos de Colombia y 1 muffin, otro de 1 filtrado pocillo de Brasil y uno cancelado de Etiopía
- **CUANDO (WHEN)** el admin consulta `reportePorOrigen { origen unidades facturado }`
- **ENTONCES (THEN)** recibe Brasil con 1 unidad y $4.040, y Colombia con 2 unidades y $14.720, ordenados por origen; Etiopía no aparece y la pastelería tampoco (no tiene origen)

#### Scenario: CA-7 reporte entre fechas
- **DADO (GIVEN)** un pedido del 2026-11-10 y otro del 2026-12-05
- **CUANDO (WHEN)** el admin consulta `reportePorOrigen(desde: "2026-12-01", hasta: "2026-12-31")`
- **ENTONCES (THEN)** sólo cuenta el pedido del 2026-12-05

#### Scenario: CA-8 fechas inválidas
- **DADO (GIVEN)** el admin logueado
- **CUANDO (WHEN)** consulta con `desde: "01/12/2026"`, con `hasta: "2026-02-30"` o con `desde` posterior a `hasta`
- **ENTONCES (THEN)** recibe `BAD_USER_INPUT` con el mensaje correspondiente

### Requirement: Probar la conexión (F9, falla 20)
`probarConexion(host)` SHALL aceptar sólo los hosts de la lista blanca y MUST hacer el ping sin pasar por un shell.

Errores: host fuera de la lista blanca → `BAD_USER_INPUT` "Host no permitido.".

#### Scenario: CA-9 host permitido
- **DADO (GIVEN)** el admin logueado
- **CUANDO (WHEN)** ejecuta `probarConexion(host: "127.0.0.1")`
- **ENTONCES (THEN)** se hace un ping a ese host y se devuelve `true` si respondió o `false` si no

#### Scenario: CA-10 host no permitido o con comandos
- **DADO (GIVEN)** el admin logueado
- **CUANDO (WHEN)** ejecuta `probarConexion` con `"google.com"` o con `"127.0.0.1; cat /etc/passwd"`
- **ENTONCES (THEN)** recibe `BAD_USER_INPUT` con "Host no permitido." y no se ejecuta ningún ping
