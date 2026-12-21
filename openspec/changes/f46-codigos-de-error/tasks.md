# Tasks

## 1. Tests en rojo

- [ ] 1.1 `tests/resolvers/codigos-de-error.test.ts`: CA-1 a CA-7 (sólo CA-6 falla al principio)
- [ ] 1.2 `tests/resolvers/costo.test.ts`: CA-10 de f28 pasa a esperar `TOO_MANY_REQUESTS`

## 2. Implementación en verde

- [ ] 2.1 `limiteSuperado` en `src/graphql/errores.ts` y `demasiadosIntentos` delegando en él (CA-5, CA-6)
- [ ] 2.2 `limiteDeCosto` usa `limiteSuperado` en `src/graphql/limites.ts` (CA-6)
- [ ] 2.3 `formatearError` recupera `TOO_MANY_REQUESTS` desde `originalError` en `src/graphql/seguridad.ts` (CA-6)
- [ ] 2.4 `SEGURIDAD-GRAPHQL.md`, falla 28: documentar el código

## 3. Cierre

- [ ] 3.1 Baterías en verde y `openspec archive f46-codigos-de-error`