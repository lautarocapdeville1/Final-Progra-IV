/**
 * F10 · Sin N+1 con DataLoader (openspec/changes/f10-sin-n-mas-uno).
 * Cuenta las consultas SQL que hace UNA petición HTTP a POST /graphql.
 */
import crypto from 'crypto';
import request from 'supertest';
import { beforeAll, describe, expect, test } from 'vitest';

import app from '../../src/app';
import * as db from '../../src/db';
import { inicializarBase } from '../../src/inicializar';
import { sesiones } from '../../src/middleware/sesion';

let cookieBarista = '';

/** Pedidos de prueba: 20 pedidos de las mesas 1 a 10, con 3 ítems cada uno. */
const PEDIDOS = Array.from({ length: 20 }, (_, i) => ({
  mesaId: (i % 10) + 1,
  items: [
    { productoId: (i % 18) + 1, cantidad: 1 },
    { productoId: 19, cantidad: 2 },
    { productoId: 20, cantidad: (i % 3) + 1 },
  ],
}));

async function sembrarPedidos(): Promise<number[]> {
  const ids: number[] = [];
  for (const pedido of PEDIDOS) {
    const { rows } = await db.query<{ id: number }>(
      "INSERT INTO pedidos (mesa_id, estado, total) VALUES ($1, 'abierto', 0) RETURNING id",
      [pedido.mesaId]
    );
    ids.push(rows[0].id);
    for (const item of pedido.items) {
      await db.query(
        'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1, $2, $3, 100)',
        [rows[0].id, item.productoId, item.cantidad]
      );
    }
  }
  return ids;
}

/** Ejecuta la operación por HTTP y devuelve la respuesta y las consultas SQL que hizo. */
async function medir(query: string, variables: Record<string, unknown> = {}) {
  const antes = db.cantidadDeConsultas();
  const res = await request(app)
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .set('Cookie', cookieBarista)
    .send({ query, variables });
  return { res, consultas: db.cantidadDeConsultas() - antes };
}

let ids: number[] = [];

beforeAll(async () => {
  await inicializarBase();
  ids = await sembrarPedidos();

  const sid = crypto.randomBytes(32).toString('hex');
  sesiones.set(sid, {
    usuario: { id: 2, username: 'barista', rol: 'barista', nombre: 'Barista' },
    creadaEn: Date.now(),
    expiraEn: Date.now() + 60_000,
    csrfToken: 't',
  });
  cookieBarista = `sid=${sid}`;
});

const COLA_COMPLETA = `query ColaCompleta {
  pedidos { id mesa { numero } items { cantidad subtotal producto { nombre precio } } }
}`;

interface PedidoResp {
  id: string;
  mesa: { numero: number };
  items: { cantidad: number; producto: { nombre: string } }[];
}

describe('F10 · sin N+1', () => {
  test('CA-1: 20 pedidos con mesa, ítems y productos en 4 consultas SQL como máximo', async () => {
    const { res, consultas } = await medir(COLA_COMPLETA);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.pedidos).toHaveLength(20);
    expect(consultas).toBeLessThanOrEqual(4);
  });

  test('CA-2: cada pedido trae sus ítems, en orden, con su producto y su mesa', async () => {
    const { res } = await medir(COLA_COMPLETA);
    const { rows: nombres } = await db.query<{ id: number; nombre: string }>('SELECT id, nombre FROM productos');
    const nombre = new Map(nombres.map((p) => [p.id, p.nombre]));

    const porId = new Map<string, PedidoResp>(res.body.data.pedidos.map((p: PedidoResp) => [p.id, p]));
    PEDIDOS.forEach((esperado, i) => {
      const pedido = porId.get(String(ids[i]));
      expect(pedido?.mesa.numero).toBe(esperado.mesaId);
      expect(pedido?.items.map((item) => [item.producto.nombre, item.cantidad])).toEqual(
        esperado.items.map((item) => [nombre.get(item.productoId), item.cantidad])
      );
    });
  });

  test('CA-3: los pedidos de cada mesa salen sin N+1 y filtrados por estado', async () => {
    await db.query("UPDATE pedidos SET estado = 'listo' WHERE id = $1", [ids[0]]);

    const { res, consultas } = await medir(
      'query PedidosDeMesas { pedidos { id mesa { numero pedidos(estado: PENDIENTE) { id } } } }'
    );

    expect(res.body.errors).toBeUndefined();
    expect(consultas).toBeLessThanOrEqual(3);
    const mesa1 = res.body.data.pedidos.find((p: { id: string }) => p.id === String(ids[10]));
    expect(mesa1.mesa.numero).toBe(1);
    expect(mesa1.mesa.pedidos.map((p: { id: string }) => p.id)).toEqual([String(ids[10])]);
    await db.query("UPDATE pedidos SET estado = 'abierto' WHERE id = $1", [ids[0]]);
  });

  test('CA-4: la caché de los loaders no pasa de una petición a otra', async () => {
    const ESTADO = 'query Estado($id: ID!) { pedido(id: $id) { estado } }';

    const primera = await medir(ESTADO, { id: String(ids[5]) });
    await db.query("UPDATE pedidos SET estado = 'preparando' WHERE id = $1", [ids[5]]);
    const segunda = await medir(ESTADO, { id: String(ids[5]) });

    expect(primera.res.body.data.pedido.estado).toBe('PENDIENTE');
    expect(segunda.res.body.data.pedido.estado).toBe('EN_PREPARACION');
  });
});
