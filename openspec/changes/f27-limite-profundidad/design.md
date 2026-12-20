# Design

## Context

Las pantallas del front anidan como mucho 5 niveles (`pedidos { items { producto { variedad { nombre } } } }`). Seis niveles deja margen sin permitir los ciclos largos.

## Goals / Non-Goals

**Goals:** máximo de 6 niveles por operación, calculado antes de ejecutar.

**Non-Goals:** medir cuánto trabajo cuesta cada nivel (falla 28).

## Decisions

- Regla propia `limiteDeProfundidad` en `src/graphql/limites.ts` en lugar de `graphql-depth-limit`: su mensaje está en inglés y refleja el nombre de la operación que mandó el cliente, y AGENTS.md pide mensajes en castellano que no repitan la entrada.
- La profundidad de cada fragmento se calcula una sola vez (memoización) y los ciclos de fragmentos se cortan, para que un documento con fragmentos encadenados no pueda agotar la CPU durante la validación.
- Se ignoran los campos que empiezan con `__`: `__typename` no suma y la introspección (cerrada en producción por la falla 25) no se evalúa.

## Risks / Trade-offs

- 6 es un tope fijo: una pantalla futura más anidada obliga a subir `MAX_PROFUNDIDAD`.