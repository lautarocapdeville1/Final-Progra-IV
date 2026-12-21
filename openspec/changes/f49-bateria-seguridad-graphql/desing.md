## Diseño
- Sin cambios de SDL, resolvers, servicios, loaders ni Zod.
- Falla 31: `hideSchemaDetailsFromClientErrors` cuando el entorno es `production`.
- Falla 32: `express.json({ limit: '100kb' })` en `/graphql`, antes del parser global.
- Riesgo: la subida de imágenes conserva sus validaciones y el token CSRF.
- Las rutas REST restantes se eliminan en otra tarea.