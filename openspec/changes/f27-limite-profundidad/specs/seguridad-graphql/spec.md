# Spec Delta

## ADDED Requirements

### Requirement: Límite de profundidad (falla 27)
La API MUST rechazar las operaciones con más de 6 niveles de campos, contando el campo raíz como nivel 1 e incluyendo los niveles que entran por fragmentos.

SDL que agrega: ninguno.

Errores: más de 6 niveles → `GRAPHQL_VALIDATION_FAILED` con "La operación supera la profundidad máxima de 6 niveles.".

#### Scenario: CA-5 hasta 6 niveles se aceptan
- **DADO (GIVEN)** `pedido(id: "1") { mesa { pedidos { mesa { pedidos { id } } } } }` (6 niveles)
- **CUANDO (WHEN)** se valida
- **ENTONCES (THEN)** no hay error de validación (la operación se ejecuta)

#### Scenario: CA-6 más de 6 niveles se rechazan, también con fragmentos
- **DADO (GIVEN)** la misma query con un nivel más (7), escrita directa y escrita ocultando el último tramo en un fragmento
- **CUANDO (WHEN)** se valida
- **ENTONCES (THEN)** las dos respuestas son `GRAPHQL_VALIDATION_FAILED` con "La operación supera la profundidad máxima de 6 niveles." y no se ejecuta ningún resolver