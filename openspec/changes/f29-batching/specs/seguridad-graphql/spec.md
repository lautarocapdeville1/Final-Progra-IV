# Spec Delta

## ADDED Requirements

### Requirement: Batching deshabilitado (falla 29)
`POST /graphql` MUST rechazar los arreglos de operaciones (batching) con HTTP 400 y sin ejecutar ninguna, y SHALL seguir aceptando una operación por petición.

SDL que agrega: ninguno.

Errores: arreglo de operaciones → HTTP 400, sin `data` de ninguna operación.

#### Scenario: CA-11 un arreglo de operaciones se rechaza
- **DADO (GIVEN)** el servidor HTTP
- **CUANDO (WHEN)** se envía por `POST /graphql` el arreglo `[{ "query": "{ __typename }" }, { "query": "{ __typename }" }]`
- **ENTONCES (THEN)** la respuesta es HTTP 400 y no trae ningún `data`

#### Scenario: CA-12 un arreglo de logins no ejecuta ningún intento
- **DADO (GIVEN)** un arreglo de 6 mutaciones `login` con contraseñas incorrectas contra la cuenta `mozo`
- **CUANDO (WHEN)** se envía por `POST /graphql`
- **ENTONCES (THEN)** la respuesta es HTTP 400 y la cuenta `mozo` no registra ningún intento fallido

#### Scenario: CA-13 una operación sola sigue funcionando
- **DADO (GIVEN)** el servidor HTTP
- **CUANDO (WHEN)** se envía `{ "query": "{ __typename }" }`
- **ENTONCES (THEN)** la respuesta es HTTP 200 con `data.__typename = "Query"`