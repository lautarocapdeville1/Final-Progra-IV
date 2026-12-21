# Spec Delta

## ADDED Requirements

### Requirement: Códigos de error esperados
Todo error esperado de la API SHALL llevar `extensions.code` según la tabla siguiente y un `message` en castellano apto para mostrarse al cliente. Un error esperado MUST NOT terminar como `INTERNAL_SERVER_ERROR`; el resto de los errores MUST responder `INTERNAL_SERVER_ERROR` con un mensaje genérico, sin stack trace ni SQL.

SDL que agrega: ninguno.

| `extensions.code` | Cuándo se usa | Equivalente REST |
|---|---|---|
| `BAD_USER_INPUT` | La entrada es inválida: cantidad fuera de rango, mesa inexistente, texto vacío | 400 |
| `NOT_FOUND` | El producto o el pedido pedido por id no existe | 404 |
| `UNAUTHENTICATED` | La operación requiere sesión y no hay una | 401 |
| `FORBIDDEN` | Hay sesión, pero el rol no alcanza | 403 |
| `TOO_MANY_REQUESTS` | Se superó el límite de intentos o de costo | 429 |
| `INTERNAL_SERVER_ERROR` | Cualquier error no previsto | 500 |

#### Scenario: CA-1 la entrada inválida responde BAD_USER_INPUT
- **DADO (GIVEN)** un cliente cualquiera, sin sesión
- **CUANDO (WHEN)** ejecuta `crearPedido` con un ítem de cantidad 0
- **ENTONCES (THEN)** responde `BAD_USER_INPUT` con "La cantidad debe estar entre 1 y 20", con `path` `["crearPedido"]` y sin `data` del pedido

#### Scenario: CA-2 un pedido inexistente responde NOT_FOUND
- **DADO (GIVEN)** que no existe el pedido 999999
- **CUANDO (WHEN)** se ejecuta `pedido(id: "999999")`
- **ENTONCES (THEN)** responde `NOT_FOUND` con "El pedido no existe."

#### Scenario: CA-3 sin sesión responde UNAUTHENTICATED
- **DADO (GIVEN)** un anónimo
- **CUANDO (WHEN)** ejecuta `pedidos { id }`
- **ENTONCES (THEN)** responde `UNAUTHENTICATED` con "Necesitás iniciar sesión."

#### Scenario: CA-4 con sesión pero sin rol responde FORBIDDEN
- **DADO (GIVEN)** un usuario con rol `cliente`
- **CUANDO (WHEN)** ejecuta `pedidos { id }`
- **ENTONCES (THEN)** responde `FORBIDDEN` con "No tenés permisos para esta operación."

#### Scenario: CA-5 el límite de intentos de login responde TOO_MANY_REQUESTS
- **DADO (GIVEN)** una cuenta con 5 logins fallidos seguidos desde la misma IP
- **CUANDO (WHEN)** se envía un sexto `login`
- **ENTONCES (THEN)** responde `TOO_MANY_REQUESTS` con "Demasiados intentos. Probá de nuevo en unos minutos."

#### Scenario: CA-6 el costo excedido responde TOO_MANY_REQUESTS
- **DADO (GIVEN)** `pedidos(limite: 50) { id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre precio } } }` (costo 5351, más que 3000)
- **CUANDO (WHEN)** lo ejecuta un mozo
- **ENTONCES (THEN)** responde `TOO_MANY_REQUESTS` con "La operación supera el costo máximo permitido." y no ejecuta ningún resolver (sin `data`)

#### Scenario: CA-7 un error no previsto responde INTERNAL_SERVER_ERROR genérico
- **DADO (GIVEN)** un servicio que falla con un error de base de datos inesperado que menciona una tabla
- **CUANDO (WHEN)** se ejecuta `pedido(id: "1")`
- **ENTONCES (THEN)** responde `INTERNAL_SERVER_ERROR` con "Error interno del servidor." y la respuesta no contiene el nombre de la tabla ni `stacktrace`