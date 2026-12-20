# Uso de IA: bitácora

Registro de lo que les pedimos a los agentes, qué devolvieron, qué estaba mal o era inseguro, cómo lo detectamos y cómo lo corregimos. Las sesiones exportadas están en [`docs/sesiones/`](docs/sesiones/), y las reglas que les damos a los agentes, en [`AGENTS.md`](AGENTS.md).

| # | Fecha | Lo registró | Tema | ¿Fallas 25 a 32? |
|---|---|---|---|---|
| 1 | 20/12 | Bautista Cutini | El agente analizó el repositorio equivocado | No |
| 2 | 20/12 | Bautista Cutini | Ejemplos del README probados contra datos viejos | No |
| 3 | 20/12 | Bautista Cutini | El README describe archivos que no existen | No |
| 4 | 20/12 | Bautista Cutini | Falla 26: un ataque que no ocurre y un test que no prueba nada | Sí |
| 5 | 20/12 | Bautista Cutini | Falla 29: un "test en rojo" que nunca estuvo en rojo | Sí |
| 6 | 20/12 | _COMPLETAR_ | Falla 28: el límite de costo deja sin cargar la cola de la barra | Sí |

---

## 1. El agente analizó el repositorio equivocado

- **Herramienta:** Claude (chat en claude.ai, con acceso a la carpeta local).
- **Qué se le pidió:** ayuda con el TP final, a partir de la consigna en PDF.
- **Qué devolvió:** un diagnóstico de que "en el GitHub del grupo no hay nada de GraphQL", con la batería de seguridad en rojo y una lista de cosas para arreglar antes de empezar.
- **Qué estaba mal:** había analizado el repositorio del TP4 (`tp4-prograIV`), que era la única carpeta que conocía de una conversación anterior, en lugar del repositorio del TP final. Supuso cuál era el repo en vez de preguntar.
- **Cómo se detectó:** en revisión. El diagnóstico no coincidía con lo que el grupo ya tenía hecho, y le pasamos el link correcto.
- **Cómo se corrigió:** el agente clonó el repo correcto y repitió el análisis. Ahí encontró las 10 funcionalidades hechas y todas las baterías en verde. Desde entonces, le damos siempre el link del repo y la rama al empezar una sesión.

## 2. Ejemplos del README probados contra datos viejos

- **Herramienta:** Claude (chat en claude.ai).
- **Qué se le pidió:** escribir el README con un ejemplo de cada operación y comprobar que los 15 ejemplos funcionaran contra la API.
- **Qué devolvió:** el README y una corrida de los ejemplos. Tres respondían con error: `cambiarEstadoPedido` ("No se puede pasar un pedido de EN_PREPARACION a EN_PREPARACION"), `cambiarRol` ("El usuario no existe") y un `pedido` que ya no estaba PENDIENTE.
- **Qué estaba mal:** el agente había dejado prendido un servidor de una prueba anterior en el mismo puerto. Los ejemplos corrieron contra esa base, con pedidos y usuarios de la corrida previa, y no contra una base nueva. Si no lo revisábamos, podíamos "arreglar" ejemplos que estaban bien.
- **Cómo se detectó:** en revisión. Los ids de la respuesta (pedido 2, reseña 3) no correspondían a una base recién creada.
- **Cómo se corrigió:** el agente identificó y cerró su propio proceso, levantó la API en otro puerto con PGlite vacío y repitió la corrida: los 15 ejemplos respondieron sin errores.

## 3. El README describe archivos que no existen

- **Herramienta:** Claude (chat en claude.ai).
- **Qué se le pidió:** reemplazar el README del TP4 por el del TP final.
- **Qué devolvió:** un README que describe el proyecto terminado. Enlaza `barra.html`, `SEGURIDAD-GRAPHQL.md`, `USO-DE-IA.md` y `docs/sesiones/`, y dice que la subida de imágenes es `POST /api/admin/imagenes`.
- **Qué estaba mal:** cuando se commiteó, ninguno de esos archivos existía, y la ruta de imágenes del código sigue siendo `POST /api/admin/subir-archivo`. Un documento que afirma cosas que no son ciertas confunde a quien corrige y a quien levanta el proyecto.
- **Cómo se detectó:** el agente lo avisó al entregarlo, y lo confirmamos comparando el README con el árbol del repo.
- **Cómo se corrigió:** _PENDIENTE._ Antes de entregar, hay que revisar cada enlace y ruta del README contra el repo final, y decidir si se renombra la ruta de imágenes (como pide la consigna) o se corrige el README.

## 4. Falla 26: un ataque que no ocurre y un test que no prueba nada

- **Herramienta:** _COMPLETAR (agente que generó la spec y el test de la falla 26)._
- **Qué se le pidió:** la spec, el test y la corrección de la falla 26 (abuso de alias).
- **Qué devolvió:** una propuesta según la cual `a1: login(...) a2: login(...)` "prueba muchas contraseñas" en una sola petición, y un test (CA-4) que comprueba que 11 `login` con alias no inician sesión ni bloquean la cuenta.
- **Qué estaba mal:** en nuestro esquema ese ataque no funciona. `login` devuelve `Usuario!`, que no puede ser nulo: el primer intento fallido anula toda la respuesta y, como las mutaciones corren en orden, los demás `login` no llegan a ejecutarse. Por eso las aserciones sobre intentos y bloqueo pasan aunque no exista el límite de alias. Lo único que hace fallar el test sin la corrección es la verificación del código `GRAPHQL_VALIDATION_FAILED`.
- **Cómo se detectó:** al observar la falla a mano, 6 logins con alias contaron un solo fallo y el login correcto siguió funcionando. Después corrimos el test en el commit "rojo" (`75efa68`) sin la aserción del código de error, y pasó.
- **Cómo se corrigió:** lo documentamos en `SEGURIDAD-GRAPHQL.md`, y la protección del login no depende del alias: el límite de intentos cuenta cada intento dentro del resolver. _PENDIENTE:_ agregar un test donde el abuso sí ocurra sin la corrección, por ejemplo 50 alias de `productos`, que antes se ejecutaban todos y devolvían 53,6 kB.

## 5. Falla 29: un "test en rojo" que nunca estuvo en rojo

- **Herramienta:** _COMPLETAR (agente que generó el test de la falla 29)._
- **Qué se le pidió:** seguir el ciclo spec → test en rojo → verde con la falla 29 (batching).
- **Qué devolvió:** el commit `8d523da`, "test(seguridad): batching deshabilitado (rojo si se enciende)", y después la corrección `allowBatchedHttpRequests: false`.
- **Qué estaba mal:** ese test nunca estuvo en rojo. Apollo Server 4 ya trae el batching apagado, así que en ese commit, sin la corrección, los 3 tests pasan. El historial dice "rojo" y no lo fue: es justo lo que la consigna pide que no pase con el TDD.
- **Cómo se detectó:** al observar la falla a mano, el arreglo de operaciones ya se rechazaba con `400` antes del cambio. Lo confirmamos corriendo el test en `8d523da`: 3 de 3 en verde.
- **Cómo se corrigió:** comprobamos que el test sí sirve como protección: con `allowBatchedHttpRequests: true`, fallan 2 de 3. La corrección de verdad es que la configuración explícita evita depender de un valor por defecto. Lo contamos así en `SEGURIDAD-GRAPHQL.md`, en vez de presentarlo como un rojo que no existió.

## 6. Falla 28: el límite de costo deja sin cargar la cola de la barra

- **Herramienta:** _COMPLETAR._
- **Qué se le pidió:** el límite de costo de la falla 28 y la pantalla `barra.html`, en tareas separadas.
- **Qué devolvió:** un límite de costo que, cuando `limite` llega en una variable, calcula el peor caso (50), y una cola de la barra que pedía `pedidos(limite: $limite)` con mesa, ítems y productos.
- **Qué estaba mal:** cada parte era correcta por separado, pero juntas la pantalla no cargaba nunca: mostraba "La operación supera el costo máximo permitido". Los tests de cada parte estaban en verde porque ninguno probaba la consulta real del front contra los límites reales.
- **Cómo se detectó:** con el test E2E de la barista (Playwright), que abre `barra.html` con la API real. El contexto del error mostró el mensaje en la pantalla.
- **Cómo se corrigió:** _PENDIENTE._ La cola pasa a pedir `pedidos(estado: PENDIENTE)` y `pedidos(estado: EN_PREPARACION)` con alias en una sola consulta, sin el `limite` en una variable.
