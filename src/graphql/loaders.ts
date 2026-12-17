import DataLoader from 'dataloader';

import * as catalogo from '../services/catalogo.service';
import * as mesas from '../services/mesas.service';
import * as pedidos from '../services/pedidos.service';
import type { EstadoPedido, Mesa, Pedido, PedidoItem, ProductoConPrecio } from '../tipos';

/**
 * Loaders de DataLoader (F10): agrupan en UNA consulta todos los pedidos de
 * un mismo tipo que se hacen durante la petición, y evitan el problema N+1.
 *
 * Se crean de nuevo en cada petición (ver contexto.ts): la caché vive lo que
 * dura la petición, así no se mezclan datos de usuarios distintos ni se
 * sirven datos viejos.
 *
 * Cada función por lote devuelve los resultados en el MISMO orden que las
 * claves, como exige DataLoader.
 */

export interface ClavePedidosDeMesa {
  mesaId: number;
  estado: EstadoPedido | null;
}

export interface Loaders {
  producto: DataLoader<number, ProductoConPrecio | null>;
  mesa: DataLoader<number, Mesa | null>;
  itemsDePedido: DataLoader<number, PedidoItem[]>;
  pedidosDeMesa: DataLoader<ClavePedidosDeMesa, Pedido[], string>;
}

/** Ordena los resultados según las claves (null si una clave no tiene resultado). */
function porClave<T>(claves: readonly number[], filas: T[], clave: (fila: T) => number): (T | null)[] {
  const indice = new Map(filas.map((fila) => [clave(fila), fila]));
  return claves.map((id) => indice.get(id) ?? null);
}

/** Agrupa las filas por clave, en el orden de las claves. */
function agrupar<T>(claves: readonly number[], filas: T[], clave: (fila: T) => number | null): T[][] {
  const grupos = new Map<number, T[]>(claves.map((id) => [id, []]));
  for (const fila of filas) {
    const id = clave(fila);
    if (id !== null) grupos.get(id)?.push(fila);
  }
  return claves.map((id) => grupos.get(id) ?? []);
}

export function crearLoaders(): Loaders {
  return {
    producto: new DataLoader(async (ids) => porClave(ids, await catalogo.obtenerVarios(ids), (p) => p.id)),

    mesa: new DataLoader(async (ids) => porClave(ids, await mesas.obtenerVarias(ids), (m) => m.id)),

    itemsDePedido: new DataLoader(async (ids) => agrupar(ids, await pedidos.itemsDeVarios(ids), (i) => i.pedido_id)),

    pedidosDeMesa: new DataLoader(
      async (claves) => {
        // Una consulta por cada estado distinto pedido en la operación.
        const estados = [...new Set(claves.map((c) => c.estado))];
        const resultados = new Map<string, Pedido[]>();
        await Promise.all(
          estados.map(async (estado) => {
            const ids = claves.filter((c) => c.estado === estado).map((c) => c.mesaId);
            const grupos = agrupar(ids, await pedidos.listarDeMesas(ids, estado), (p) => p.mesa_id);
            ids.forEach((id, i) => resultados.set(`${id}|${estado ?? ''}`, grupos[i]));
          })
        );
        return claves.map((c) => resultados.get(`${c.mesaId}|${c.estado ?? ''}`) ?? []);
      },
      { cacheKeyFn: (c) => `${c.mesaId}|${c.estado ?? ''}` }
    ),
  };
}
