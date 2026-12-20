# Design

## Context

Las listas se arman completas en los servicios y los loaders (F10) ya evitan el N+1, pero nada acota cuántos objetos se piden. Con el ciclo `Pedido.mesa` / `Mesa.pedidos` el costo crece con cada nivel.

## Goals / Non-Goals

**Goals:** acotar el tamaño de cada lista raíz y rechazar, antes de ejecutar, las operaciones cuyo costo máximo posible supera el presupuesto.

**Non-Goals:** paginar por cursor, cobrar distinto cada campo, medir el costo real.

## Decisions

- `paginar(lista, argumentos)` en `src/graphql/paginacion.ts`: valida con Zod (`esquemaPaginacion`) y recorta con `slice`. El SDL declara `limite: Int = 20` y `desplazamiento: Int = 0`, así que el resolver siempre recibe valores.
- La regla `limiteDeCosto` en `src/graphql/limites.ts` recorre el documento con el esquema: `costo(campo) = 1 + multiplicador * costo(hijos)`. El multiplicador sólo aplica a campos lista. Los fragmentos se calculan una sola vez (memoización) y los campos `__` cuestan 0.
- `MAX_COSTO = 3000`: una lista de pedidos con sus ítems y productos con el límite por defecto cuesta 2141 y pasa; la misma con `limite: 50` cuesta 5351 y se rechaza.
- Si el `limite` llega por variable, la validación no conoce su valor y toma el peor caso (50). Las pantallas pesadas usan el valor literal o una query más liviana.
- Mensaje fijo y en castellano: "La operación supera el costo máximo permitido.".

## Risks / Trade-offs

- El costo es una cota superior teórica, no el trabajo real: rechaza operaciones que en la práctica serían baratas pero nunca deja pasar una cara.
- Recortar con `slice` después de leer todo no baja el trabajo de la base; alcanza para acotar la respuesta. Pasar `LIMIT/OFFSET` a SQL queda como mejora.