# Proposal

## Why

El login, el logout y "quién soy" tienen que pasar a GraphQL (F8) sin perder lo que se corrigió en el TP4: sesión con cookie segura, mismo mensaje de error si falla el usuario o la contraseña (falla 17) y límite de intentos (falla 12), que ahora se cuenta por intento de login y no por petición HTTP, porque una sola petición puede traer muchos `login` con alias.

## What Changes

- `login(usuario, contrasena): Usuario!` crea la misma sesión con cookie del TP4.
- `logout: Boolean!` destruye la sesión en el servidor y borra la cookie.
- `yo: Usuario` devuelve el usuario actual o `null`.
- El límite de intentos (`rateLimitLogin`) se consulta y se registra en cada `login`, también cuando vienen varios con alias en la misma operación.
- Resolver del enum `Rol` y del tipo `Usuario` (sin exponer la contraseña).

Fuera de alcance: límite de alias por operación (falla 26, epic de seguridad), registro de usuarios nuevos, cambio de contraseña.

## Capabilities

### New Capabilities
- `sesion`: inicio y cierre de sesión con cookie y consulta del usuario actual.

### Modified Capabilities

## Impact

- Código: `src/graphql/resolvers/usuario.ts`, `src/graphql/validacion.ts`, `src/seguridad/rateLimitLogin.ts` (sin cambios), `usuarios.service.autenticar` (sin cambios).
- Tests: `tests/resolvers/sesion.test.ts`, `tests/integracion/sesion.test.ts`.
