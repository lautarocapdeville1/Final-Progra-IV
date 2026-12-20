# Spec Delta

## ADDED Requirements

### Requirement: Límite de alias por operación (falla 26)
La API MUST rechazar los documentos con más de 10 alias, sin ejecutar ningún resolver.

SDL que agrega: ninguno.

Errores: más de 10 alias → `GRAPHQL_VALIDATION_FAILED` con "La operación supera el máximo de 10 alias.".

#### Scenario: CA-3 hasta 10 alias se aceptan
- **DADO (GIVEN)** una query con 10 campos con alias
- **CUANDO (WHEN)** se ejecuta
- **ENTONCES (THEN)** responde con `data` y sin errores

#### Scenario: CA-4 más de 10 alias se rechazan y no ejecutan nada
- **DADO (GIVEN)** una mutación con 11 `login` con alias y contraseñas incorrectas contra la cuenta `mozo`
- **CUANDO (WHEN)** se ejecuta
- **ENTONCES (THEN)** la respuesta es `GRAPHQL_VALIDATION_FAILED` con "La operación supera el máximo de 10 alias.", no se registra ningún intento fallido y no se inicia sesión