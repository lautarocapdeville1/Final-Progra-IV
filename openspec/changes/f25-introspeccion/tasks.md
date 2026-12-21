# Tasks

## 1. Tests en rojo

- [x] 1.1 Crear pruebas para rechazar `__schema` en producción (`tests/resolvers/introspeccion.test.ts`, CA-1).
- [x] 1.2 Crear pruebas para rechazar `__type` en producción (`tests/resolvers/introspeccion.test.ts`, CA-1).
- [x] 1.3 Crear pruebas para verificar que `__schema` sigue disponible fuera de producción (`tests/resolvers/introspeccion.test.ts`, CA-2).
- [x] 1.4 Crear pruebas para verificar que `__typename` sigue funcionando en producción (`tests/resolvers/introspeccion.test.ts`, CA-2).

## 2. Implementación en verde

- [x] 2.1 Configurar `introspection` según el entorno en `src/graphql/servidor.ts`.
- [x] 2.2 Verificar que producción rechace las consultas de introspección sin ejecutar resolvers ni exponer datos.

## 3. Verificación y cierre

- [x] 3.1 Ejecutar `npm test -- tests/resolvers/introspeccion.test.ts` y comprobar los 4 tests aprobados.
- [ ] 3.2 Obtener revisión y aprobación de la especificación mediante Pull Request.
- [ ] 3.3 Archivar el cambio con `openspec archive f25-introspeccion`, una vez completados los requisitos pendientes.
