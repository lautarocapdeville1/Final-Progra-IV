# Design

## Context

`src/app.ts` exporta una app de Express sincrónica que usan los tests con Supertest. Apollo Server 4 necesita `await server.start()` antes de montar `expressMiddleware`. La sesión del TP4 vive en `middleware/sesion.ts` (cookie `sid`, `obtenerSesion`, `crearSesion`, `destruirSesion`).

## Goals / Non-Goals

**Goals:** un único `POST /graphql`, 405 para el resto de los métodos, `csrfPrevention`, contexto con el usuario de la sesión y `formatError` seguro.

**Non-Goals:** resolvers de negocio, límites de las fallas 27 a 32, quitar REST.

## Decisions

- **Servidor** (`src/graphql/servidor.ts`): `crearServidor()` arma `ApolloServer<Contexto>` con `typeDefs(entorno)`, los resolvers, `csrfPrevention: true`, `includeStacktraceInErrorResponses: false`, `formatError` y la landing page deshabilitada (no hay Sandbox: además la CSP de helmet no la dejaría cargar).
- **Montaje sin volver asíncrona la app**: `server.start()` se dispara al importar y la ruta `POST /graphql` espera esa promesa antes de delegar en `expressMiddleware`. Así `app.ts` sigue exportando la app y los tests no cambian.
- **405**: `app.all('/graphql')`, después del POST, responde 405 con un cuerpo GraphQL (`errors[0].extensions.code = METHOD_NOT_ALLOWED`) y la cabecera `Allow: POST`.
- **Contexto** (`src/graphql/contexto.ts`): `crearContexto({ req, res })` devuelve `{ usuario, ip, sesion }`. `sesion.iniciar(usuario)` y `sesion.cerrar()` envuelven `crearSesion` / `destruirSesion` + `limpiarCookieSesion`; así los resolvers de login y logout no tocan `req`/`res` y se pueden probar con un contexto falso. En F10 se suman los loaders.
- **Errores** (`src/graphql/errores.ts`): helpers `errorEntrada`, `noEncontrado`, `noAutenticado`, `prohibido`, `demasiadosIntentos` que crean `GraphQLError` con su código.
- **formatError** (`src/graphql/seguridad.ts`): lista blanca de códigos esperados (los cinco de la consigna más los de Apollo para errores de parseo, validación y variables). Del error sólo se devuelven `message`, `locations`, `path` y `extensions.code`. Lo demás se registra en el log del servidor y se responde genérico.

## Risks / Trade-offs

- `csrfPrevention` alcanza porque la cookie es `SameSite=Lax` y las peticiones con `application/json` desde otro origen disparan preflight (que falla: no hay CORS). Las rutas REST que quedan siguen con su token anti-CSRF.
- Los mensajes de error de Apollo por variables inválidas pueden incluir el valor recibido: se revisa en las fallas de XSS (5 a 7) del epic de seguridad.
- El límite de tamaño del body sigue siendo el global de 1 MB hasta la falla 32.
