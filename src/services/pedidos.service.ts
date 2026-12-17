import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import * as catalogo from './catalogo.service';
import { ErrorDeNegocio } from './errores';
import * as mesas from './mesas.service';
import type { EstadoPedido, Pedido, PedidoConItems, PedidoItem, Producto } from '../tipos';

/** Un renglón del pedido, tal como llega en el cuerpo de la petición. */
export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

/** Pedido nuevo, tal como llega en el cuerpo de la petición. */
export interface NuevoPedido {
  mesa: string;
  cliente: string;
  items: ItemPedido[];
}

/** Id tal como llega en la URL (texto) o ya convertido. */
type Id = number | string;

/**
 * Servicio de pedidos.
 *
 * -----------------------------------------------------------------------------
 * FALLA — Validación de entrada débil o insuficiente (OWASP A04:2021)
 * -----------------------------------------------------------------------------
 * No se valida nada de lo que llega en el cuerpo de la petición:
 *  - `cantidad` puede ser negativa (el total del pedido queda negativo),
 *    cero, un número decimal o un texto.
 *  - No hay un máximo de items ni de cantidad (DoS / facturas absurdas).
 *  - `mesa` y `cliente` no se validan ni se acotan en longitud.
 *  - Si el productoId no existe, la excepción sube y se filtra el stack.
 *
 * La corrección es validar TIPO (entero), RANGO (1..N), LONGITUD y FORMATO
 * de cada campo en el servidor, usando listas blancas.
 * -----------------------------------------------------------------------------
 */

/**
 * Crea un pedido a partir de una lista de items { productoId, cantidad }.
 * Total = suma de calcularPrecio(producto) x cantidad
 */
export async function crear({
  mesa,
  cliente,
  items,
}: NuevoPedido): Promise<PedidoConItems | null> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('El pedido debe contener items');
  }

  for (const item of items) {
    if (
      !Number.isInteger(item?.cantidad) ||
      item.cantidad < 1 ||
      !Number.isInteger(item?.productoId) ||
      item.productoId < 1
    ) {
      throw new Error('Datos de pedido inválidos');
    }
  }

  const filas: {
    productoId: number;
    cantidad: number;
    precioUnitario: number;
  }[] = [];

  for (const item of items) {
    const producto = await buscarProducto(item.productoId);

    if (!producto) {
      throw new Error('Producto inexistente');
    }

    const precioUnitario = calcularPrecio(producto);

    filas.push({
      productoId: producto.id,
      cantidad: item.cantidad,
      precioUnitario,
    });
  }

  const total = filas.reduce(
    (acc, f) => acc + f.precioUnitario * f.cantidad,
    0
  );

  const { rows } = await db.query<Pedido>(
    `INSERT INTO pedidos (mesa, cliente, estado, total)
      VALUES ($1, $2, 'abierto', $3)
     RETURNING *`,
    [mesa, cliente, total]
  );

  const pedido = rows[0];

  for (const fila of filas) {
    await db.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
        VALUES ($1, $2, $3, $4)`,
      [pedido.id, fila.productoId, fila.cantidad, fila.precioUnitario]
    );
  }

  return obtenerConItems(pedido.id);
}

/** Busca un producto por id (helper interno). */
async function buscarProducto(productoId: number): Promise<Producto> {
  const { rows } = await db.query<Producto>('SELECT * FROM productos WHERE id = $1', [productoId]);
  return rows[0];
}

/** Lista pedidos (con filtro opcional por mesa). */
/** Lista pedidos (con filtro opcional por mesa). */
export async function listar(mesa?: string): Promise<Pedido[]> {
  let sql = 'SELECT * FROM pedidos';
  const valores: unknown[] = [];

  if (mesa !== undefined && mesa !== '') {
    valores.push(mesa);
    sql += ` WHERE mesa = $${valores.length}`;
  }

  sql += ' ORDER BY id DESC';

  const { rows } = await db.query<Pedido>(sql, valores);
  return rows;
}

/** Devuelve un pedido con sus items. */
export async function obtenerConItems(id: Id): Promise<PedidoConItems | null> {
  const { rows: pedidos } = await db.query<Pedido>(
    'SELECT * FROM pedidos WHERE id = $1',
    [id]
  );
  const pedido = pedidos[0];
  if (!pedido) return null;

  const { rows: items } = await db.query<PedidoItem>(
    `SELECT pi.*, pr.nombre AS producto_nombre
      FROM pedido_items pi
      JOIN productos pr ON pr.id = pi.producto_id
      WHERE pi.pedido_id = $1`,
    [id]
  );

  return { ...pedido, items };
}

/** Cambia el estado de un pedido. */
export async function cambiarEstado(id: Id, estado: string): Promise<Pedido | null> {
  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, id]
  );
  return rows[0] || null;
}

/* ============================================================================
 * API GraphQL
 * ========================================================================== */

/** Pedido nuevo de la API GraphQL: mesa opcional (null = retirar en la barra). */
export interface NuevoPedidoGraphql {
  mesaId: number | null;
  items: ItemPedido[];
}

/**
 * Crea un pedido en estado PENDIENTE ('abierto').
 *
 * Todas las verificaciones (mesa y productos) se hacen ANTES de escribir: un
 * pedido rechazado no deja nada guardado. El precio de cada ítem sale de
 * calcularPrecio(); el cliente nunca lo manda.
 */
export async function crearPedido({ mesaId, items }: NuevoPedidoGraphql): Promise<Pedido> {
  if (mesaId !== null && !(await mesas.obtener(mesaId))) {
    throw new ErrorDeNegocio('entrada', 'La mesa no existe.');
  }

  const ids = [...new Set(items.map((item) => item.productoId))];
  const productos = new Map((await catalogo.obtenerVarios(ids)).filter((p) => p.activo).map((p) => [p.id, p]));
  if (productos.size !== ids.length) {
    throw new ErrorDeNegocio('entrada', 'Uno de los productos no existe.');
  }

  const filas = items.map((item) => {
    const producto = productos.get(item.productoId);
    if (!producto) throw new ErrorDeNegocio('entrada', 'Uno de los productos no existe.');
    return { productoId: producto.id, cantidad: item.cantidad, precioUnitario: producto.precio };
  });
  const total = filas.reduce((acumulado, fila) => acumulado + fila.precioUnitario * fila.cantidad, 0);

  const { rows } = await db.query<Pedido>(
    "INSERT INTO pedidos (mesa_id, estado, total) VALUES ($1, 'abierto', $2) RETURNING *",
    [mesaId, total]
  );
  const pedido = rows[0];

  for (const fila of filas) {
    await db.query(
      'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
      [pedido.id, fila.productoId, fila.cantidad, fila.precioUnitario]
    );
  }

  return pedido;
}

/** Ítems de un pedido, en el orden en que se cargaron. */
export async function itemsDe(pedidoId: number): Promise<PedidoItem[]> {
  const { rows } = await db.query<PedidoItem>(
    `SELECT pi.*, pr.nombre AS producto_nombre
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pi.pedido_id = $1
      ORDER BY pi.id`,
    [pedidoId]
  );
  return rows;
}

/** Devuelve un pedido por id, o null. */
export async function obtener(id: number): Promise<Pedido | null> {
  const { rows } = await db.query<Pedido>('SELECT * FROM pedidos WHERE id = $1', [id]);
  return rows[0] ?? null;
}

/* ----------------------------------------------------------------------------
 * Estados (F6)
 * -------------------------------------------------------------------------- */

/**
 * Transiciones permitidas:
 *   PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO
 *   PENDIENTE → CANCELADO
 * ENTREGADO y CANCELADO son finales.
 */
const TRANSICIONES: Record<EstadoPedido, readonly EstadoPedido[]> = {
  abierto: ['preparando', 'cancelado'],
  preparando: ['listo'],
  listo: ['entregado'],
  entregado: [],
  cancelado: [],
};

/** Nombre de cada estado tal como lo ve el cliente de la API (enum de GraphQL). */
const ETIQUETAS: Record<EstadoPedido, string> = {
  abierto: 'PENDIENTE',
  preparando: 'EN_PREPARACION',
  listo: 'LISTO',
  entregado: 'ENTREGADO',
  cancelado: 'CANCELADO',
};

export function transicionValida(desde: EstadoPedido, hasta: EstadoPedido): boolean {
  return TRANSICIONES[desde].includes(hasta);
}

/** Lista pedidos con filtros opcionales, del más viejo al más nuevo (orden de cola). */
export async function listarPedidos(filtros: { mesaId?: number | null; estado?: EstadoPedido | null }): Promise<Pedido[]> {
  // Texto SQL fijo: cada filtro es un parámetro que, si viene null, no filtra.
  const { rows } = await db.query<Pedido>(
    `SELECT * FROM pedidos
      WHERE ($1::int IS NULL OR mesa_id = $1)
        AND ($2::text IS NULL OR estado = $2)
      ORDER BY creado_en, id`,
    [filtros.mesaId ?? null, filtros.estado ?? null]
  );
  return rows;
}

/**
 * Cambia el estado de un pedido si la transición es válida.
 * El UPDATE exige que el estado no haya cambiado desde que se leyó: si dos
 * personas avanzan el mismo pedido a la vez, sólo una lo logra.
 */
export async function cambiarEstadoPedido(id: number, estado: EstadoPedido): Promise<Pedido> {
  const pedido = await obtener(id);
  if (!pedido) throw new ErrorDeNegocio('no-encontrado', 'El pedido no existe.');

  const rechazo = new ErrorDeNegocio(
    'entrada',
    `No se puede pasar un pedido de ${ETIQUETAS[pedido.estado]} a ${ETIQUETAS[estado]}.`
  );
  if (!transicionValida(pedido.estado, estado)) throw rechazo;

  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 AND estado = $3 RETURNING *',
    [estado, id, pedido.estado]
  );
  if (!rows[0]) throw rechazo;
  return rows[0];
}

/* ----------------------------------------------------------------------------
 * Consultas por lote (F10, DataLoader)
 * -------------------------------------------------------------------------- */

/** Ítems de varios pedidos en UNA consulta, en el orden en que se cargaron. */
export async function itemsDeVarios(pedidoIds: readonly number[]): Promise<PedidoItem[]> {
  if (pedidoIds.length === 0) return [];
  const { rows } = await db.query<PedidoItem>(
    `SELECT pi.*, pr.nombre AS producto_nombre
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pi.pedido_id = ANY($1::int[])
      ORDER BY pi.id`,
    [[...pedidoIds]]
  );
  return rows;
}

/** Pedidos de varias mesas (con un estado opcional) en UNA consulta. */
export async function listarDeMesas(mesaIds: readonly number[], estado: EstadoPedido | null): Promise<Pedido[]> {
  if (mesaIds.length === 0) return [];
  const { rows } = await db.query<Pedido>(
    `SELECT * FROM pedidos
      WHERE mesa_id = ANY($1::int[])
        AND ($2::text IS NULL OR estado = $2)
      ORDER BY creado_en, id`,
    [[...mesaIds], estado]
  );
  return rows;
}
