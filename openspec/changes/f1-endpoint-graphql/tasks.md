# Tasks

## 1. Tests en rojo

- [ ] 1.1 `tests/integracion/endpoint.test.ts`: CA-1, CA-2, CA-3, CA-4 y CA-9
- [ ] 1.2 `tests/unit/contexto.test.ts`: CA-5 y CA-6
- [ ] 1.3 `tests/unit/format-error.test.ts`: CA-7 y CA-8

## 2. Implementación en verde

- [ ] 2.1 `src/graphql/errores.ts` con los helpers de errores (cubre CA-8)
- [ ] 2.2 `src/graphql/seguridad.ts` con `formatearError` (CA-7, CA-8)
- [ ] 2.3 `src/graphql/contexto.ts` con `crearContexto` (CA-5, CA-6)
- [ ] 2.4 `src/graphql/servidor.ts` y montaje en `src/app.ts`, con 405 para los otros métodos (CA-1 a CA-4, CA-9)

## 3. Cierre

- [ ] 3.1 `npm test`, `npm run test:rest`, `npm run test:seguridad` y `npm run check:security` en verde
- [ ] 3.2 Archivar el cambio con `openspec archive f1-endpoint-graphql`
