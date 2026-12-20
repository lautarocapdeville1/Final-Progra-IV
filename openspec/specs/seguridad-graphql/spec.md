# Spec Delta

## Purpose

Define los cierres y límites de la API GraphQL contra el reconocimiento del esquema y el abuso de recursos.

## ADDED Requirements

### Requirement: Introspección cerrada en producción (falla 25)
En producción la API MUST rechazar las consultas de introspección (`__schema` y `__type`) y SHALL seguir aceptando `__typename`. En desarrollo y test la introspección queda abierta.

SDL que agrega: ninguno.

Errores: introspección en producción → `GRAPHQL_VALIDATION_FAILED`, sin `data` y sin ejecutar ningún resolver.

#### Scenario: CA-1 la introspección se rechaza en producción
- **DADO (GIVEN)** un servidor creado para el entorno `production`
- **CUANDO (WHEN)** se envía `{ __schema { types { name } } }` o `{ __type(name: "Mutation") { fields { name } } }`
- **ENTONCES (THEN)** la respuesta trae `GRAPHQL_VALIDATION_FAILED` y ningún nombre de tipo ni de campo

#### Scenario: CA-2 fuera de producción sigue disponible y __typename siempre anda
- **DADO (GIVEN)** un servidor de desarrollo y uno de producción
- **CUANDO (WHEN)** el de desarrollo recibe `{ __schema { queryType { name } } }` y el de producción recibe `{ __typename }`
- **ENTONCES (THEN)** el de desarrollo responde `Query` y el de producción responde `{ __typename: "Query" }` sin errores