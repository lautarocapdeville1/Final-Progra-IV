# sesion Specification

## Purpose

Permite iniciar y cerrar sesión por GraphQL con la cookie de sesión del TP4 y saber quién es el usuario actual, sin revelar si un usuario existe y limitando los intentos fallidos.

## Requirements

### Requirement: Iniciar sesión (F8)
`login(usuario, contrasena)` SHALL crear una sesión con cookie y devolver el usuario, y MUST responder el mismo error si falla el usuario o la contraseña.

```graphql
type Usuario { id: ID! usuario: String! rol: Rol! }
type Mutation { login(usuario: String!, contrasena: String!): Usuario! }
```

Errores: credenciales incorrectas → `UNAUTHENTICATED`; formato inválido → `BAD_USER_INPUT`; límite superado → `TOO_MANY_REQUESTS` "Demasiados intentos. Probá de nuevo en unos minutos.".

#### Scenario: CA-1 login correcto
- **DADO (GIVEN)** el usuario `barista` con contraseña `cafe123`
- **CUANDO (WHEN)** ejecuta `login(usuario: "barista", contrasena: "cafe123") { usuario rol }`
- **ENTONCES (THEN)** recibe `{ usuario: "barista", rol: BARISTA }` y se inicia su sesión

#### Scenario: CA-2 mismo error para usuario inexistente y contraseña mala
- **DADO (GIVEN)** el usuario `barista`
- **CUANDO (WHEN)** se intenta con la contraseña equivocada y con un usuario que no existe
- **ENTONCES (THEN)** las dos respuestas son idénticas: `UNAUTHENTICATED` con "Usuario o contraseña incorrectos." y no se inicia sesión

#### Scenario: CA-3 credenciales con formato inválido
- **DADO (GIVEN)** el servidor
- **CUANDO (WHEN)** se intenta con usuario vacío, con contraseña vacía o con un usuario de 51 caracteres
- **ENTONCES (THEN)** la respuesta es `BAD_USER_INPUT` con "Falta usuario o contraseña."

#### Scenario: CA-4 la respuesta no expone la contraseña
- **DADO (GIVEN)** un login correcto
- **CUANDO (WHEN)** se inspecciona el tipo `Usuario` y la respuesta
- **ENTONCES (THEN)** no hay ningún campo con la contraseña ni con su hash

### Requirement: Límite de intentos por intento de login (F8, fallas 12 y 26)
El límite de intentos MUST contarse por cada `login` ejecutado, aunque varios vengan con alias en una sola operación.

#### Scenario: CA-5 bloqueo después de 5 fallos
- **DADO (GIVEN)** 5 intentos fallidos seguidos contra la cuenta `barista`
- **CUANDO (WHEN)** se intenta otra vez, incluso con la contraseña correcta
- **ENTONCES (THEN)** la respuesta es `TOO_MANY_REQUESTS` y no se inicia sesión

#### Scenario: CA-6 los alias no esquivan el límite
- **DADO (GIVEN)** la cuenta `mozo` sin intentos fallidos
- **CUANDO (WHEN)** una sola operación trae 8 `login` con alias y contraseñas incorrectas
- **ENTONCES (THEN)** como `login` es no nulo y las mutaciones se ejecutan en serie, la operación se corta en el primer fallo: hay un solo error (`UNAUTHENTICATED` en el primer alias), `data` es `null` y se cuenta un intento, de modo que con 4 fallos más la cuenta queda bloqueada

#### Scenario: CA-6b una cuenta bloqueada sigue bloqueada con alias
- **DADO (GIVEN)** la cuenta `mozo` bloqueada después de 5 fallos
- **CUANDO (WHEN)** una operación trae varios `login` con alias, uno con la contraseña correcta
- **ENTONCES (THEN)** el primer alias responde `TOO_MANY_REQUESTS`, no se ejecuta ningún otro y no se inicia sesión

### Requirement: Cerrar sesión y usuario actual (F8)
`logout` SHALL destruir la sesión en el servidor y borrar la cookie; `yo` SHALL devolver el usuario de la sesión o `null`.

```graphql
type Query { yo: Usuario }
type Mutation { logout: Boolean! }
```

#### Scenario: CA-7 yo con y sin sesión
- **DADO (GIVEN)** un visitante anónimo y un admin logueado
- **CUANDO (WHEN)** cada uno consulta `yo { usuario rol }`
- **ENTONCES (THEN)** el anónimo recibe `null` y el admin `{ usuario: "valentina", rol: ADMIN }`

#### Scenario: CA-8 logout
- **DADO (GIVEN)** un usuario logueado
- **CUANDO (WHEN)** ejecuta `logout`
- **ENTONCES (THEN)** recibe `true` y la sesión se cierra

#### Scenario: CA-9 la cookie de sesión de punta a punta
- **DADO (GIVEN)** el servidor HTTP
- **CUANDO (WHEN)** se hace `login` por `POST /graphql`, después `yo` con la cookie recibida, después `logout` y otra vez `yo`
- **ENTONCES (THEN)** el login setea la cookie `sid` con `HttpOnly` y `SameSite=Lax`, el primer `yo` devuelve el usuario, el logout borra la cookie y el último `yo` devuelve `null`
