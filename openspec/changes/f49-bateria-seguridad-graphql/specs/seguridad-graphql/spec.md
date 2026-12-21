## ADDED Requirements

### Requirement: Batería de seguridad contra GraphQL
`npm run test:seguridad` SHALL verificar contra `/graphql` las correcciones del TP4 y las fallas 25 a 32.

#### Scenario: CA-1 inyección SQL
- **GIVEN** un argumento con SQL **WHEN** se envía **THEN** no amplía resultados ni filtra datos
#### Scenario: CA-2 XSS
- **GIVEN** una entrada con HTML **WHEN** hay un error **THEN** el mensaje no la refleja
#### Scenario: CA-3 CSRF
- **GIVEN** una mutación enviada como formulario **WHEN** llega **THEN** responde 400 y no se ejecuta
#### Scenario: CA-4 validación
- **GIVEN** una entrada fuera de rango **WHEN** se envía **THEN** responde `BAD_USER_INPUT`
#### Scenario: CA-5 sesión y autorización
- **GIVEN** un usuario sin el rol **WHEN** opera **THEN** responde `FORBIDDEN` y nada cambia
#### Scenario: CA-6 comandos
- **GIVEN** un host con operadores de shell **WHEN** se prueba **THEN** responde `BAD_USER_INPUT`
#### Scenario: CA-7 exposición y login
- **GIVEN** un error o un login fallido **WHEN** responde **THEN** no filtra detalles y limita los intentos (`TOO_MANY_REQUESTS`)
#### Scenario: CA-8 falla 25
- **GIVEN** producción **WHEN** se hace introspección **THEN** se rechaza (`GRAPHQL_VALIDATION_FAILED`)
#### Scenario: CA-9 falla 26
- **GIVEN** más de 10 alias **WHEN** se envían **THEN** `GRAPHQL_VALIDATION_FAILED`
#### Scenario: CA-10 falla 27
- **GIVEN** 7 niveles **WHEN** se envían **THEN** `GRAPHQL_VALIDATION_FAILED`
#### Scenario: CA-11 falla 28
- **GIVEN** una consulta costosa **WHEN** se envía **THEN** `TOO_MANY_REQUESTS`
#### Scenario: CA-12 falla 29
- **GIVEN** un arreglo de operaciones **WHEN** llega **THEN** 400
#### Scenario: CA-13 falla 30
- **GIVEN** un anónimo **WHEN** pide `pedido { mesa { pedidos } }` **THEN** `UNAUTHENTICATED` o `FORBIDDEN`
#### Scenario: CA-14 falla 31
- **GIVEN** producción **WHEN** se pide un campo mal escrito **THEN** no hay sugerencias
#### Scenario: CA-15 falla 32
- **GIVEN** un body de más de 100 KB **WHEN** llega **THEN** 413
#### Scenario: CA-16 imágenes
- **GIVEN** un archivo que no es imagen **WHEN** se sube a `/api/admin/imagenes` **THEN** 400