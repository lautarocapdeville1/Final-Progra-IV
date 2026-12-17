# api-graphql Specification

## Purpose

Define cómo se expone la API GraphQL por HTTP: un único endpoint, sólo por POST, protegido contra CSRF, con el usuario de la sesión en el contexto y con errores que nunca filtran detalles internos.

SDL que agrega: ninguno (el esquema completo se publicó en TPFINAL-32). Operación de prueba usada en los criterios:

```graphql
query Salud { __typename }
```

Errores:

| Situación | Respuesta |
|---|---|
| `GET /graphql` (con query o con mutación) | HTTP 405, la operación no se ejecuta |
| POST "simple" sin `Content-Type: application/json` ni cabecera propia | HTTP 400 (csrfPrevention) |
| Error no previsto en un resolver | `extensions.code: INTERNAL_SERVER_ERROR`, mensaje genérico |
| Error esperado (`BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN`, `TOO_MANY_REQUESTS`) | se mantiene su `extensions.code` y su `message` |

## Requirements

### Requirement: Endpoint único por POST
La API SHALL exponer todas sus operaciones en `POST /graphql` y MUST rechazar cualquier otro método sobre `/graphql` sin ejecutar la operación.

#### Scenario: CA-1 una query por POST responde
- **DADO (GIVEN)** el servidor levantado
- **CUANDO (WHEN)** se envía `query Salud { __typename }` por `POST /graphql` con `Content-Type: application/json`
- **ENTONCES (THEN)** la respuesta es HTTP 200 con `data.__typename = "Query"` y sin `errors`

#### Scenario: CA-2 una query por GET se rechaza
- **DADO (GIVEN)** el servidor levantado
- **CUANDO (WHEN)** se envía `GET /graphql?query={__typename}`
- **ENTONCES (THEN)** la respuesta es HTTP 405 y no trae `data`

#### Scenario: CA-3 una mutación por GET nunca se ejecuta
- **DADO (GIVEN)** un usuario con sesión iniciada
- **CUANDO (WHEN)** se envía `GET /graphql?query=mutation{logout}` con su cookie
- **ENTONCES (THEN)** la respuesta es HTTP 405 y la sesión sigue activa

### Requirement: Protección CSRF
La API MUST rechazar las peticiones que un formulario de otro sitio puede enviar sin preflight (CSRF), exigiendo `Content-Type: application/json` o una cabecera propia.

#### Scenario: CA-4 un POST text/plain se rechaza
- **DADO (GIVEN)** el servidor levantado
- **CUANDO (WHEN)** se envía `POST /graphql` con `Content-Type: text/plain`
- **ENTONCES (THEN)** la respuesta es HTTP 400 y la operación no se ejecuta

### Requirement: Contexto con la sesión
Cada operación SHALL recibir en su contexto el usuario de la sesión con cookie del TP4, o `null` si no hay sesión válida.

#### Scenario: CA-5 contexto anónimo
- **DADO (GIVEN)** una petición sin cookie de sesión
- **CUANDO (WHEN)** se arma el contexto
- **ENTONCES (THEN)** `usuario` es `null`

#### Scenario: CA-6 contexto con sesión
- **DADO (GIVEN)** una petición con la cookie de una sesión válida del usuario `barista`
- **CUANDO (WHEN)** se arma el contexto
- **ENTONCES (THEN)** `usuario` tiene el id, el nombre de usuario y el rol de esa sesión

### Requirement: Errores sin detalles internos
Los errores esperados SHALL conservar su `extensions.code` y su mensaje. Cualquier otro error MUST responderse como `INTERNAL_SERVER_ERROR` con el mensaje "Error interno del servidor." y sin stack trace, SQL ni otras extensiones.

#### Scenario: CA-7 un error no previsto se oculta
- **DADO (GIVEN)** un resolver que lanza `Error('relation "usuarios" does not exist')`
- **CUANDO (WHEN)** se formatea el error
- **ENTONCES (THEN)** el mensaje es "Error interno del servidor.", el código es `INTERNAL_SERVER_ERROR`, no hay `stacktrace` ni texto del error original, y se conserva `path` (el nombre del campo que falló, que no es un detalle interno)

#### Scenario: CA-8 un error esperado se conserva
- **DADO (GIVEN)** un resolver que lanza un error `BAD_USER_INPUT` con el mensaje "La cantidad debe estar entre 1 y 20"
- **CUANDO (WHEN)** se formatea el error
- **ENTONCES (THEN)** el mensaje y el código se mantienen y no se agregan otras extensiones

### Requirement: Healthcheck
`GET /api/salud` SHALL seguir respondiendo para el healthcheck de Docker.

#### Scenario: CA-9 el healthcheck responde
- **DADO (GIVEN)** el servidor levantado
- **CUANDO (WHEN)** se pide `GET /api/salud`
- **ENTONCES (THEN)** la respuesta es HTTP 200 con `ok: true`
