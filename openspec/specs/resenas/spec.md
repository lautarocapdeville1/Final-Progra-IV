# resenas Specification

## Purpose

Permite que los clientes logueados publiquen reseñas de la cafetería y que cualquiera las lea, con el texto guardado tal cual y validado en el servidor.

## Requirements

### Requirement: Listar reseñas (F7)
`resenas` SHALL devolver todas las reseñas, de la más nueva a la más vieja, a cualquier visitante.

```graphql
type Resena { id: ID! autor: String! texto: String! puntaje: Int! creadaEn: String! }
type Query { resenas: [Resena!]! }
```

#### Scenario: CA-1 cualquiera lee las reseñas
- **DADO (GIVEN)** dos reseñas publicadas, una después de la otra
- **CUANDO (WHEN)** un visitante sin sesión consulta `resenas { autor texto puntaje creadaEn }`
- **ENTONCES (THEN)** recibe las dos, la más nueva primero, con `creadaEn` en ISO 8601

### Requirement: Publicar una reseña (F7)
`crearResena(texto, puntaje)` SHALL guardar la reseña con el nombre del usuario logueado como autor y MUST exigir sesión, un texto de 1 a 500 caracteres que no sea sólo espacios y un puntaje entero de 1 a 5.

```graphql
type Mutation { crearResena(texto: String!, puntaje: Int!): Resena! }   # usuario logueado
```

Errores: sin sesión → `UNAUTHENTICATED`; texto vacío, sólo espacios o de más de 500 caracteres → `BAD_USER_INPUT` "La reseña debe tener entre 1 y 500 caracteres."; puntaje fuera de 1 a 5 → `BAD_USER_INPUT` "El puntaje debe estar entre 1 y 5.".

#### Scenario: CA-2 un cliente logueado publica una reseña
- **DADO (GIVEN)** el usuario "cliente" con sesión iniciada, cuyo nombre es "Cliente"
- **CUANDO (WHEN)** ejecuta `crearResena(texto: "Muy buen café", puntaje: 5)`
- **ENTONCES (THEN)** recibe la reseña con `autor: "Cliente"`, el texto y el puntaje, y aparece primera en `resenas`

#### Scenario: CA-3 sin sesión no se publica
- **DADO (GIVEN)** un visitante sin sesión
- **CUANDO (WHEN)** ejecuta `crearResena`
- **ENTONCES (THEN)** recibe `UNAUTHENTICATED` y no se guarda nada

#### Scenario: CA-4 largo del texto
- **DADO (GIVEN)** un cliente logueado
- **CUANDO (WHEN)** publica un texto vacío, uno de sólo espacios, uno de 501 caracteres y uno de exactamente 500
- **ENTONCES (THEN)** los tres primeros reciben `BAD_USER_INPUT` con "La reseña debe tener entre 1 y 500 caracteres." y el de 500 se publica

#### Scenario: CA-5 rango del puntaje
- **DADO (GIVEN)** un cliente logueado
- **CUANDO (WHEN)** publica con puntaje 0, 6, 1 y 5
- **ENTONCES (THEN)** 0 y 6 reciben `BAD_USER_INPUT` con "El puntaje debe estar entre 1 y 5." y 1 y 5 se publican

#### Scenario: CA-6 el texto se guarda tal cual
- **DADO (GIVEN)** un cliente logueado
- **CUANDO (WHEN)** publica el texto `<img src=x onerror=alert(1)> ¡rico!`
- **ENTONCES (THEN)** `resenas` lo devuelve idéntico (sin escapar ni recortar): el escape lo hace el front al mostrarlo

#### Scenario: CA-7 el autor no lo elige el cliente
- **DADO (GIVEN)** un cliente logueado
- **CUANDO (WHEN)** envía `crearResena` con un argumento `autor`
- **ENTONCES (THEN)** la operación se rechaza con `GRAPHQL_VALIDATION_FAILED` y no se guarda nada
