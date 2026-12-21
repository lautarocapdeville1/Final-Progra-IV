# REST vs GraphQL: qué ganamos y qué perdimos

La comparación sale de nuestra propia API, antes y después de la migración, con el catálogo de 20 productos.

## Cantidad de peticiones

Pantalla de pedidos del panel (`admin.html`), recargada con la sesión iniciada y la caché desactivada. Medido con Chrome DevTools, en Network → Fetch/XHR:

| | REST (TP4) | GraphQL |
|---|---|---|
| Peticiones | 10 | _PENDIENTE_ |
| Transferido | 15,0 kB | _PENDIENTE_ |

De las 10 peticiones REST, una sola trae los pedidos. El resto arma las otras secciones del panel, y `facturacion` y `mas-vendido` se piden dos veces cada una, porque cada sección busca sus datos por separado.

La diferencia más grande está en la cola de la barra, que necesita los ítems de cada pedido. Con 20 pedidos pendientes:

| | REST | GraphQL |
|---|---|---|
| Peticiones | 21 (la lista y una por pedido) | 1 |
| Cuerpo de las respuestas | 10,2 kB | 3,8 kB |

Con la mala señal de la que se queja Valentina, lo que pesa es la cantidad de viajes al servidor. El costo no desaparece, se muda: si los resolvers fueran ingenuos, esa única petición haría decenas de consultas SQL. Por eso usamos DataLoader, y un test comprueba que 20 pedidos con sus mesas y productos se resuelven en 4 consultas como máximo.

## Qué ganamos

- **Cada pantalla pide lo que usa.** El menú completo pesa 5,8 kB con REST. Pidiendo sólo `id`, `nombre` y `precio`, pesa 1,3 kB.
- **Una pantalla nueva no necesita un endpoint nuevo.** La cola de la barra usa operaciones que ya estaban en el esquema.
- **Un contrato tipado.** El esquema valida los tipos antes de llegar al resolver, y de ahí salen los tipos de TypeScript del servidor.

## Qué perdimos

- **Caché HTTP.** `GET /api/productos` devuelve un `ETag`: si el menú no cambió, la API responde `304` sin cuerpo y el navegador usa su copia. Con GraphQL todo viaja por `POST` a la misma URL y con `Cache-Control: no-store`, así que el menú se descarga de nuevo cada vez. Para recuperarlo harían falta un cliente con caché propia o consultas persistidas por `GET`.
- **Códigos de estado.** Pedir un pedido inexistente daba `404`. Ahora da `200`, con `NOT_FOUND` en `errors[].extensions.code`. El front tiene que revisar `errors` aunque el HTTP sea 200, y un monitoreo que mire sólo los códigos HTTP no se entera de esas fallas. El `400` queda para las consultas mal formadas o que no cumplen el esquema.
- **Subida de archivos.** GraphQL no la resuelve de forma nativa. Las extensiones que la agregan usan `multipart/form-data`, un formato que un formulario de otro sitio puede enviar, y eso reabre la puerta al CSRF. Por eso las imágenes siguen en una ruta REST, con las validaciones del TP4.
- **Costo previsible.** En REST cada ruta hace siempre más o menos el mismo trabajo. En GraphQL lo decide quien escribe la consulta, y hay que poner límites de profundidad, alias, costo y tamaño (fallas 27, 28, 26 y 32).

## Conclusión

Para Origen el cambio conviene: hay varias pantallas que miran los mismos datos de formas distintas, y clientes con mala señal. Si la API tuviera una sola pantalla, o si casi todo fuera contenido público que cambia poco, REST con caché HTTP sería más simple y alcanzaría.
