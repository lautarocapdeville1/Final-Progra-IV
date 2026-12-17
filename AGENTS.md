# AGENTS.md — reglas para agentes de IA en Cafetería Origen

Este archivo es el contexto para cualquier agente (Claude Code, OpenCode u
otro) que trabaje en el repositorio. Las reglas son obligatorias.

## Stack

- Node 22 y TypeScript con `"strict": true`. **Prohibido `any`**, también en resolvers y tests.
- Express 4 + Apollo Server 4.13 (`@apollo/server`, `expressMiddleware`) y graphql 16.
- PostgreSQL 16 en Docker; PGlite en memoria para `npm test` (sin Docker).
- DataLoader para las relaciones, Zod para validar la entrada de las mutaciones.
- Vitest (unit, resolvers, integración), Supertest y Playwright para E2E.
- GraphQL Code Generator: `src/graphql/schema.graphql` es la única fuente de verdad. Después de tocar el esquema se corre `npm run codegen` y se commitean los tipos generados.

## Flujo obligatorio: SDD → TDD

Cada funcionalidad (F1 a F10) y cada falla de seguridad (25 a 32) sigue este orden, con un commit por paso:

1. `spec: <funcionalidad>` — el cambio de OpenSpec en `openspec/changes/<cambio>/` (proposal, design, tasks y specs con criterios CA-n en formato Dado/Cuando/Entonces). El grupo la revisa y la aprueba en un PR **antes** de escribir código.
2. `test: <funcionalidad> (rojo)` — los tests de los criterios, fallando. El nombre de cada test empieza con su criterio: `CA-3: rechaza cantidad 0 con BAD_USER_INPUT`.
3. `feat: <funcionalidad> (verde)` — la implementación mínima que pone los tests en verde.
4. `refactor: <funcionalidad>`, si hace falta, con los tests en verde.
5. Al terminar, se archiva el cambio con `openspec archive <cambio>`.

## Los tests no se tocan para que pasen

**El agente no puede modificar un test para que pase.** Si un test está mal, primero se corrige la especificación en un commit propio (`spec: …`), después el test y recién ahí el código. Tampoco se borran ni se saltean tests (`.skip`, `.only`, `todo`) para poner la batería en verde.

## Seguridad (límites que no se negocian)

- Consultas SQL siempre parametrizadas (`$1, $2…`). Nunca se concatena ni se interpola la entrada en SQL.
- La autorización se controla en cada resolver (y en cada campo sensible), nunca sólo en el front.
- Los mensajes de `errors[].message` están en castellano, no reflejan la entrada del usuario y nunca incluyen stack trace ni SQL.
- No se agregan queries de diagnóstico ni se habilitan Sandbox, Playground o introspección en producción.
- `probarConexion` valida el host contra la lista blanca y nunca invoca un shell.
- Límites de GraphQL: profundidad, costo, alias, batching y tamaño del body (fallas 25 a 32).
- No se escriben scripts que automaticen ataques; todo se prueba contra localhost.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm test` | Vitest: unit, resolvers e integración, con PGlite (sin Docker) |
| `npm run test:seguridad` | Batería de seguridad |
| `npm run check:security` | Checklist estático de seguridad |
| `npm run codegen` | Regenera los tipos a partir del esquema |
| `npm run typecheck` | `tsc --noEmit` |

## Commits

Conventional Commits en castellano (`tipo(alcance): descripción`). Los commits generados con un agente llevan el trailer `Co-Authored-By` del agente.
