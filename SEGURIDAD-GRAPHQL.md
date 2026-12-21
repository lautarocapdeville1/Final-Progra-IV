# Seguridad de la API GraphQL: fallas 25 a 32

Las fallas siguen la numeración del TP4. Cada una se observó a mano contra `localhost`, con peticiones sueltas desde la consola del navegador o Postman, sin scripts que automaticen ataques. Comparamos la versión de `dev` antes de las correcciones con la versión actual.

Cada sección sigue el formato de la consigna: qué es, cómo se observó, cómo se corrigió y qué test la cubre. Al final va lo que cambiaríamos en un proyecto real.

| # | Falla | Corrección | Test |
|---|---|---|---|
| 25 | Introspección abierta en producción | `introspection` según el entorno | `tests/resolvers/introspeccion.test.ts` |
| 26 | Abuso de alias | Máximo de 10 alias por operación | `tests/resolvers/alias.test.ts` |
| 27 | Consultas profundas | Máximo de 6 niveles | `tests/resolvers/profundidad.test.ts` |
| 28 | Consultas costosas | Paginación y costo máximo de 3000 | `tests/resolvers/costo.test.ts` |
| 29 | Batching sin límite | Batching deshabilitado | `tests/integracion/batching.test.ts` |
| 30 | Autorización por campo ausente | Control de rol en `Mesa.pedidos` | `tests/resolvers/cola-barra.test.ts` (CA-11) |
| 31 | Mensajes que filtran el esquema | _PENDIENTE_ | _PENDIENTE_ |
| 32 | Tamaño de petición sin límite | _PENDIENTE_ | _PENDIENTE_ |

---

## 25. Introspección abierta en producción

**Qué es.** Las consultas `__schema` y `__type` devuelven el mapa completo de la API: cada tipo, campo, argumento y mutación, incluidas las que son sólo para el personal. Le ahorra a un atacante todo el reconocimiento.

**Cómo se observó.** En desarrollo, sin iniciar sesión, enviamos:

```graphql
{ __schema { mutationType { fields { name } } } }
```

La respuesta lista las siete mutaciones, entre ellas `cambiarRol` y `probarConexion`, que sólo puede usar un admin. Con `NODE_ENV=production`, la misma consulta ya se rechazaba antes del cambio: Apollo Server 4 cierra la introspección por defecto en producción. O sea que no estaba abierta, pero dependía de un valor por defecto que nadie había elegido ni probado.

**Cómo se corrigió.** `crearServidor(entorno)` fija `introspection: entorno !== 'production'` de forma explícita (`src/graphql/servidor.ts`), y la landing page (Sandbox) está deshabilitada con `ApolloServerPluginLandingPageDisabled`. En desarrollo y en test la introspección sigue abierta, porque la usan las herramientas y GraphQL Code Generator.

**Qué test la cubre.** `tests/resolvers/introspeccion.test.ts`: en producción, `__schema` y `__type` se rechazan con `GRAPHQL_VALIDATION_FAILED` y la respuesta no menciona `Mutation`, `Pedido` ni `probarConexion`. Fuera de producción la introspección funciona, y `__typename` funciona siempre.

**En un proyecto real.** Cerrar la introspección no esconde el esquema: el JavaScript del front trae todas las operaciones que usa, y la falla 31 filtra nombres por otro lado. Sirve para no regalar el mapa, pero la defensa de verdad es la autorización en cada campo. En producción, además, conviene aceptar sólo una lista de operaciones conocidas (consultas persistidas).

---

## 26. Abuso de alias

**Qué es.** Con alias, una sola petición HTTP ejecuta la misma operación muchas veces: `p0: productos {…} p1: productos {…} …`. Cualquier límite que cuente peticiones HTTP ve una sola.

**Cómo se observó.** Enviamos una consulta con 50 alias de `productos { nombre precio }`. Antes del cambio se ejecutaron todos: la respuesta pesó 53,6 kB, contra 1,1 kB de una sola copia.

También probamos el ataque de la consigna: 6 `login` con alias y contraseñas distintas en una sola mutación. En nuestro esquema no funcionó, por un efecto lateral: `login` devuelve `Usuario!`, que no puede ser nulo. El primer intento fallido anula toda la respuesta, y como las mutaciones se ejecutan en orden, las demás no llegan a correr. Comprobamos que el login correcto seguía andando después, cosa que no pasaría si se hubieran contado 6 fallos, porque el límite es 5. Esa protección es accidental: alcanza con que `login` pase a devolver `Usuario` sin `!` para que los alias prueben muchas contraseñas por petición.

**Cómo se corrigió.** Una regla de validación (`limiteDeAlias` en `src/graphql/limites.ts`) rechaza los documentos con más de 10 alias, antes de ejecutar cualquier resolver. Responde `GRAPHQL_VALIDATION_FAILED` con "La operación supera el máximo de 10 alias.". El límite de intentos de login (falla 12 del TP4) sigue contando cada intento dentro del resolver, no cada petición.

**Qué test la cubre.** `tests/resolvers/alias.test.ts`: 10 alias pasan y 11 se rechazan. Además, 11 `login` con alias no ejecutan ningún intento: no inician sesión y la cuenta no queda bloqueada.

**En un proyecto real.** El límite de intentos tiene que estar donde se valida la contraseña, como lo tenemos, y no en el borde HTTP. El tope de alias es una segunda capa contra la multiplicación de carga. También mediríamos cuántas operaciones resuelve cada cliente por minuto, no sólo cuántas peticiones hace.

---

## 27. Consultas profundas

**Qué es.** El esquema tiene un ciclo: `Pedido.mesa` devuelve una `Mesa` y `Mesa.pedidos` devuelve pedidos. Sin límite, `pedido { mesa { pedidos { mesa { pedidos … } } } }` se anida tanto como entre en el body, y cada nivel multiplica la respuesta y las consultas a la base.

**Cómo se observó.** Con sesión de barista y 3 pedidos en la mesa 4, enviamos una consulta de 9 niveles:

```graphql
{ pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } } } }
```

Antes del cambio se ejecutó completa. Con sólo 3 pedidos, cada nivel repetía la lista entera, así que la respuesta crecía como 3 × 3 × 3 × 3.

**Cómo se corrigió.** Una regla de validación (`limiteDeProfundidad` en `src/graphql/limites.ts`) rechaza las operaciones con más de 6 niveles. El campo raíz cuenta como nivel 1. Lo que entra por fragmentos también cuenta, así que esconder el último tramo en un `...fragmento` no sirve, y cada fragmento se calcula una sola vez para que validar no sea caro. `__typename` no suma niveles.

**Qué test la cubre.** `tests/resolvers/profundidad.test.ts`: 6 niveles pasan, 7 se rechazan, 7 con fragmento se rechazan, y `__typename` no cuenta.

**En un proyecto real.** El máximo tiene que salir de la consulta más profunda que usa el front, con un poco de margen. Lo combinaríamos con un tiempo máximo de ejecución por operación, porque una consulta poco profunda pero ancha también puede ser cara (eso lo cubre la falla 28).

---

## 28. Consultas costosas

**Qué es.** Una consulta puede ser poco profunda y aun así muy cara: listas sin tope, o muchos campos que disparan consultas a la base. Sin paginación, `pedidos` devuelve la tabla entera.

**Cómo se observó.** Con 120 pedidos cargados, `{ pedidos { id items { producto { nombre } } } }` devolvió los 120 en una sola respuesta. Tampoco había forma de pedir menos: el argumento `limite` no existía y la API respondía "Unknown argument".

**Cómo se corrigió.** Dos cambios:

- **Paginación.** Las listas aceptan `limite` (de 1 a 50, por defecto 20) y `desplazamiento`. Un valor fuera de rango da `BAD_USER_INPUT`. La misma consulta de antes ahora devuelve 20 pedidos.
- **Costo máximo.** Una regla de validación (`limiteDeCosto` en `src/graphql/limites.ts`) calcula el costo antes de ejecutar: cada campo cuesta 1, y una lista multiplica el costo de sus hijos por la cantidad máxima que puede traer. Si pasa de 3000, se rechaza con `TOO_MANY_REQUESTS` y el mensaje "La operación supera el costo máximo permitido.".

Cuando `limite` llega en una variable, la regla no puede ver su valor, porque valida el documento antes de recibir las variables. Por eso asume el peor caso, 50. Esto nos pasó en la cola de la barra: pedía `pedidos(limite: $limite)` con muchos campos y la pantalla no cargaba. Lo detectó el test E2E de la barista, y se resuelve escribiendo la consulta sin esa variable.

**Qué test la cubre.** `tests/resolvers/costo.test.ts`: la paginación recorta, por defecto trae 20, los límites fuera de rango se rechazan, una consulta pesada con `limite: 50` se rechaza, y ni la variable ni un fragmento esquivan el cálculo.

**En un proyecto real.** Le daríamos un peso distinto a cada campo según lo que cuesta resolverlo, en lugar de 1 para todos, y un presupuesto de costo por cliente y por minuto, como hacen las APIs públicas de GitHub o Shopify. Para listas largas, mejor paginación por cursor que por desplazamiento.

---

## 29. Batching sin límite

**Qué es.** Con batching, el body de un solo `POST /graphql` es un arreglo de operaciones y cada una se ejecuta por separado. Es otra forma de esquivar el límite de alias, el costo y el límite de intentos, porque cada operación pasa su propia validación.

**Cómo se observó.** Enviamos un arreglo con dos operaciones. Tanto antes como después del cambio, la respuesta fue `400` con "Operation batching disabled.": Apollo Server 4 viene con el batching apagado. Igual que en la 25, no estaba abierto, pero dependía de un valor por defecto que podía cambiar con una actualización o con una línea de configuración.

**Cómo se corrigió.** `crearServidor` fija `allowBatchedHttpRequests: false` de forma explícita, con un comentario que explica por qué (`src/graphql/servidor.ts`). Elegimos deshabilitarlo en lugar de permitir hasta 5 operaciones porque el front hace una petición por operación y no lo necesita.

**Qué test la cubre.** `tests/integracion/batching.test.ts`, con Supertest contra `POST /graphql`: un arreglo se rechaza con `400`; un arreglo de 6 `login` no ejecuta ningún intento ni bloquea la cuenta; y una operación sola sigue funcionando. El test se escribió para que falle si alguien vuelve a encender el batching.

**En un proyecto real.** Si un cliente necesitara batching, lo permitiríamos con un tope bajo y contando cada operación del arreglo en los límites de costo y de intentos, no el arreglo entero como una sola.

---

## 30. Autorización por campo ausente

**Qué es.** Una consulta pública puede llegar a datos privados a través de una relación. `pedido(id)` es público, porque el cliente sigue su pedido conociendo el id, pero desde ahí `mesa { pedidos }` llevaría a los pedidos de otros clientes de esa mesa.

**Cómo se observó.** Sin iniciar sesión y con 3 pedidos en la mesa 4, enviamos:

```graphql
{ pedido(id: "1") { estado mesa { numero pedidos { id total items { cantidad producto { nombre } } } } } }
```

Hoy la respuesta trae el estado del pedido propio y un error `UNAUTHENTICATED` en `pedido.mesa.pedidos`, sin datos de los otros pedidos. Para ver la falla, comentamos en una copia local el control de rol de `Mesa.pedidos`: la misma consulta devolvió los tres pedidos de la mesa con totales e ítems.

**Cómo se corrigió.** El resolver de `Mesa.pedidos` (`src/graphql/resolvers/mesa.ts`) llama a `exigirRol(contexto, PERSONAL)` antes de buscar los pedidos. El control está en el campo sensible, no sólo en la query raíz `pedidos`, porque se puede llegar al mismo dato por otro camino. Se implementó así desde la funcionalidad 6 de la cola de la barra.

**Qué test la cubre.** `tests/resolvers/cola-barra.test.ts`, CA-11: un anónimo que pide `pedido { mesa { pedidos } }` recibe `UNAUTHENTICATED` en ese campo y la respuesta no contiene ningún `total`. Comprobamos que, si se quita el control, ese test falla.

**En un proyecto real.** Usaríamos una capa de autorización por campo declarada en el esquema (por ejemplo, una directiva `@auth` o graphql-shield) con todo denegado por defecto, para que un campo nuevo no quede abierto por olvido. Y un test por rol y por campo sensible.

---

## 31. Mensajes que filtran el esquema

**Qué es.** Si una consulta tiene un campo mal escrito, GraphQL sugiere el correcto: "¿Quisiste decir `cambiarRol`?". Con la introspección cerrada, esas sugerencias permiten reconstruir los nombres de las operaciones ocultas probando nombres parecidos.

**Cómo se observó.** Con `NODE_ENV=production` y sin sesión, enviamos:

```graphql
mutation { cambiarRo(usuarioId: "1", rol: ADMIN) { id } }
```

La respuesta fue `Cannot query field "cambiarRo" on type "Mutation". Did you mean "cambiarRol"?`: confirma que existe una mutación de administración que la introspección escondía. Al momento de escribir esto, la falla sigue abierta.

**Cómo se corrigió.** _PENDIENTE._ La versión de Apollo Server que usamos tiene la opción `hideSchemaDetailsFromClientErrors`, que saca las sugerencias de los mensajes. Hay que activarla sólo en producción, para que en desarrollo sigan ayudando.

**Qué test la cubre.** _PENDIENTE._

**En un proyecto real.** Las sugerencias son útiles mientras se programa, así que las apagaríamos sólo en producción. Con consultas persistidas, un nombre desconocido ni siquiera llega a validarse.

---

## 32. Tamaño de petición sin límite

**Qué es.** Un documento GraphQL de varios megas obliga al servidor a leerlo y parsearlo entero antes de poder rechazarlo, aunque la consulta en sí sea trivial.

**Cómo se observó.** Enviamos `{ __typename }` seguido de un comentario de 300 KB. La respuesta fue `200` con `{"data":{"__typename":"Query"}}`: el servidor leyó y parseó los 300 KB. Hoy el único tope es el `express.json({ limit: '1mb' })` del TP4, diez veces más de lo que pide la consigna. Al momento de escribir esto, la falla sigue abierta.

**Cómo se corrigió.** _PENDIENTE._ La consigna propone un límite de unos 100 KB para el body de `/graphql`.

**Qué test la cubre.** _PENDIENTE._

**En un proyecto real.** Pondríamos el límite también en el proxy inverso (por ejemplo, `client_max_body_size` en nginx), para que la petición se corte antes de llegar a Node. Además, limitaríamos la cantidad de tokens que acepta el parser (`maxTokens`), porque un documento chico puede tener muchos tokens.
