# Design

## Context

La tabla `comentarios` del TP4 tiene `autor`, `texto`, `calificacion` y `creado_en`. `comentarios.service.crear` limita el texto a 280 caracteres con un `Error` genérico (que en GraphQL sería `INTERNAL_SERVER_ERROR`). El front ya muestra las reseñas con `textContent` (TP4, VUL-07).

## Goals / Non-Goals

**Goals:** `resenas`, `crearResena` con sesión y Zod, texto sin modificar.

**Non-Goals:** sanitizar HTML en el servidor (se descarta: cambiaría el texto del usuario y el escape correcto depende de dónde se muestre).

## Decisions

- **Mapper**: `Resena` usa la fila de `comentarios`. `puntaje <- calificacion`, `creadaEn <- creado_en.toISOString()`. Las filas viejas del TP4 con `autor` o `texto` nulos se muestran como "Anónimo" y "" (el esquema los declara no nulos).
- **Autor**: `usuario.nombre ?? usuario.username` del contexto. El esquema no tiene argumento `autor`, así que GraphQL rechaza cualquier intento de mandarlo.
- **Validación** (`esquemaResena`): `texto` con `min(1)`, `max(500)` y un `refine` que exige al menos un carácter que no sea espacio; `puntaje` entero de 1 a 5. Mensajes fijos.
- **Servicio**: `comentarios.crear` sube el límite a 500 y lanza `ErrorDeNegocio('entrada', …)`; la ruta REST conserva su validación de 280 propia, así que su comportamiento no cambia.
- **Orden**: `ORDER BY id DESC` (ya lo hacía el servicio).

## Risks / Trade-offs

- XSS almacenado: el texto queda en la base tal cual. Se mitiga en la salida: el front usa `textContent` y la CSP de helmet bloquea scripts inline. Los mensajes de error no reflejan el texto (falla 5 a 7).
- Spam de reseñas: una cuenta puede publicar muchas; se podría limitar por usuario en un proyecto real.
