# Design

## Context

TP4: `usuarios.autenticar` compara con bcrypt contra un hash señuelo si el usuario no existe (mismo tiempo de respuesta); `rateLimitLogin` cuenta fallos por cuenta y por IP; `crearSesion`/`destruirSesion` manejan la cookie `sid`. F1 dejó `contexto.sesion.iniciar/cerrar` y `contexto.ip`.

## Goals / Non-Goals

**Goals:** `login`, `logout`, `yo` y el tipo `Usuario` con las mismas garantías del TP4.

**Non-Goals:** límite de alias por operación (falla 26 completa), recuperar contraseña.

## Decisions

- **Resolver de login** (`src/graphql/resolvers/usuario.ts`):
  1. Valida con Zod (`esquemaCredenciales`, mismos límites que `validarCredenciales` del TP4).
  2. `rateLimitLogin.consultar(ip, usuario)`: si está bloqueado, `TOO_MANY_REQUESTS`.
  3. `usuarios.autenticar`: si falla, `registrarFallo` y `UNAUTHENTICATED` con el mensaje único.
  4. Si sale bien, `registrarExito`, `contexto.sesion.iniciar(usuario)` y devuelve `{ id, username, rol, nombre }` (nunca la fila con el hash).
- **Por intento**: como cada alias ejecuta su propio resolver, el contador avanza en cada uno; GraphQL ejecuta las mutaciones en serie, así que el orden es determinista.
- **logout**: siempre devuelve `true` (también sin sesión), para no revelar nada.
- **Usuario**: mapper `UsuarioSesion`; `usuario <- username`; enum `Rol` con `ADMIN <-> 'admin'`, etc.

## Risks / Trade-offs

- El contador vive en memoria del proceso: con varias réplicas habría que moverlo a Redis.
- Bloquear por cuenta permite a un atacante bloquear a un usuario legítimo por 15 minutos (denegación de servicio dirigida); es el costo aceptado frente a la fuerza bruta.
