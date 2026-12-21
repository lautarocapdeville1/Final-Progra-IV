## Why
La batería `test:seguridad` del TP4 prueba las fallas contra REST. La consigna pide migrarla a `/graphql` y sumar al menos un test por cada falla de la 25 a la 32.

## What Changes
- Cada test del TP4 pasa a su equivalente contra `POST /graphql`.
- Tests nuevos para las fallas 25 a 32.
- Falla 31: sin sugerencias en producción. Falla 32: body de `/graphql` hasta 100 KB.
- `POST /api/admin/subir-archivo` pasa a `POST /api/admin/imagenes`.
- Se reemplaza el test del token anti-CSRF por los de `csrfPrevention` y `SameSite` (justificar en el PR).

## Impact
Tests de seguridad, `package.json`, `src/app.ts`, `src/graphql/servidor.ts`, `src/routes/admin.routes.ts`. Sin cambios en el SDL.