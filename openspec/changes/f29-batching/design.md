# Design

## Context

Apollo Server 4 trae el batching apagado por defecto, pero depender del valor por defecto es frágil: una actualización o alguien que lo prenda "para probar" reabre la falla sin que ningún test lo note.

## Goals / Non-Goals

**Goals:** batching deshabilitado a propósito y con un test que lo vigile.

**Non-Goals:** soportar batching con tope.

## Decisions

- Se elige "deshabilitado" y no "máximo 5": el front no lo usa y es una superficie menos. Si algún día hace falta, `allowBatchedHttpRequests: true` más un tope de 5 operaciones se especifica en un cambio nuevo.
- `allowBatchedHttpRequests: false` explícito en `crearServidor`, con el comentario de la falla.
- El test es de integración (Supertest sobre `app`), porque el batching es un comportamiento del transporte HTTP y no se ve con `executeOperation`.

## Risks / Trade-offs

- Este test nace en verde porque Apollo ya viene con el batching apagado; el cambio de código sólo lo deja explícito. El test protege contra una regresión futura.