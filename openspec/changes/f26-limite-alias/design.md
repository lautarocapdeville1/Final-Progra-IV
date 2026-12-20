# Design

## Context

F8 ya cuenta cada `login` por intento, pero un atacante sigue pudiendo empaquetar muchos intentos en una sola petición, o pedir la misma query cara muchas veces con alias.

## Goals / Non-Goals

**Goals:** máximo de 10 alias por documento, rechazado en validación.

**Non-Goals:** limitar operaciones sin alias, medir el costo (falla 28).

## Decisions

- Regla de validación propia (`limiteDeAlias`) en `src/graphql/limites.ts`, registrada en `validationRules` de `ApolloServer`. Cuenta los campos con `alias` en todo el documento, fragmentos incluidos.
- El máximo es la constante `MAX_ALIAS = 10`: alcanza para las pantallas del front (que usa pocos alias) y deja pasar el CA-6 de F8, que manda 8 `login`.
- El mensaje es fijo y en castellano: "La operación supera el máximo de 10 alias."

## Risks / Trade-offs

- Contar por documento y no por operación es más estricto si un documento trae varias operaciones; es aceptable porque el front manda una por petición.
- Quien no usa alias puede repetir campos distintos; eso lo acotan profundidad y costo.