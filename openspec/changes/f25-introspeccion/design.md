# Design

## Context

Apollo Server 4 abre la introspección según `NODE_ENV` del proceso. `crearServidor(entorno)` ya recibe el entorno como parámetro (para el esquema de test), pero no lo usa para esto, así que un servidor creado con `'production'` dentro de un proceso de test o de staging seguiría abierto.

## Goals / Non-Goals

**Goals:** introspección cerrada en producción y abierta en el resto, decidida por el parámetro `entorno`.

**Non-Goals:** ocultar sugerencias de campos, autenticar la introspección, limitar el resto de las operaciones.

## Decisions

- `introspection: entorno !== 'production'` en el constructor de `ApolloServer`. Apollo agrega la regla de validación `NoIntrospection`, así que la consulta se rechaza con `GRAPHQL_VALIDATION_FAILED` sin ejecutar resolvers.
- Se decide con el parámetro y no con `process.env`, para poder probar los dos modos en el mismo proceso.

## Risks / Trade-offs

- Cerrar la introspección no reemplaza la autorización en cada resolver: quien conozca el esquema por otra vía igual puede probar operaciones.
- Las herramientas de desarrollo (Sandbox, codegen contra el endpoint) dejan de andar contra producción; el codegen del proyecto lee `schema.graphql` y no se ve afectado.