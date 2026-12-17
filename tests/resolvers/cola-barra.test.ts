/**
 * F6 · Cola de la barra (openspec/changes/f6-cola-barra).
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import type { Contexto } from '../../src/graphql/contexto';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, contextoAnonimo, contextoCon, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();
const barista = contextoCon('barista');
const mozo = contextoCon('mozo');
const admin = contextoCon('admin');
const cliente = contextoCon('cliente');

const CREAR = 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }';
const PEDIDOS = `query Pedidos($mesaId: Int, $estado: EstadoPedido) {
  pedidos(mesaId: $mesaId, estado: $estado) { id estado mesa { numero } }
}`;
const CAMBIAR = `mutation CambiarEstado($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}`;

interface PedidoResp {
  id: string;
  estado: string;
  mesa: { numero: number } | null;
}

async function crearPedido(mesaId: number | null = null): Promise<string> {
  const res = await ejecutar<{ crearPedido: { id: string } }>(servidor, CREAR, {
    input: { mesaId, items: [{ productoId: '1', cantidad: 1 }] },
  });
  const id = res.data?.crearPedido.id;
  if (!id) throw new Error(JSON.stringify(res.errors));
  return id;
}

async function ponerEstado(id: string, estado: string): Promise<void> {
  await db.query('UPDATE pedidos SET estado = $1 WHERE id = $2', [estado, Number(id)]);
}

async function estadoEnLaBase(id: string): Promise<string> {
  const { rows } = await db.query<{ estado: string }>('SELECT estado FROM pedidos WHERE id = $1', [Number(id)]);
  return rows[0].estado;
}

function cambiar(id: string, estado: string, contexto: Contexto = barista) {
  return ejecutar<{ cambiarEstadoPedido: { id: string; estado: string } }>(servidor, CAMBIAR, { id, estado }, contexto);
}

function listar(variables: Record<string, unknown>, contexto: Contexto = barista) {
  return ejecutar<{ pedidos: PedidoResp[] }>(servidor, PEDIDOS, variables, contexto);
}

beforeAll(async () => {
  await inicializarBase();
});

describe('F6 · cola de pedidos del personal', () => {
  test('CA-1: la barista ve los pendientes del más viejo al más nuevo', async () => {
    await db.query("UPDATE pedidos SET estado = 'entregado'");
    const ids = [await crearPedido(1), await crearPedido(2), await crearPedido()];
    const listo = await crearPedido(5);
    await ponerEstado(listo, 'listo');

    const res = await listar({ estado: 'PENDIENTE' });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pedidos.map((p) => p.id)).toEqual(ids);
    expect(res.data?.pedidos.every((p) => p.estado === 'PENDIENTE')).toBe(true);
  });

  test('CA-2: filtra por mesa', async () => {
    await crearPedido(2);
    await crearPedido(7);
    await crearPedido(7);

    const res = await listar({ mesaId: 7 }, mozo);

    expect(res.data?.pedidos.length).toBeGreaterThanOrEqual(2);
    expect(res.data?.pedidos.every((p) => p.mesa?.numero === 7)).toBe(true);
  });

  test('CA-3: sólo el personal ve la cola', async () => {
    expect(codigo(await listar({}, contextoAnonimo()))).toBe('UNAUTHENTICATED');
    expect(codigo(await listar({}, cliente))).toBe('FORBIDDEN');
    expect((await listar({}, mozo)).errors).toBeUndefined();
    expect((await listar({}, admin)).errors).toBeUndefined();
  });

  test('CA-4: la cola de la barra sale en una sola consulta con alias', async () => {
    const enPreparacion = await crearPedido(3);
    await ponerEstado(enPreparacion, 'preparando');

    const res = await ejecutar<{ pendientes: unknown[]; enPreparacion: { id: string }[] }>(
      servidor,
      `query ColaBarra {
        pendientes: pedidos(estado: PENDIENTE) { id creadoEn mesa { numero } items { producto { nombre } cantidad } }
        enPreparacion: pedidos(estado: EN_PREPARACION) { id creadoEn mesa { numero } items { producto { nombre } cantidad } }
      }`,
      {},
      barista
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.pendientes.length).toBeGreaterThan(0);
    expect(res.data?.enPreparacion.map((p) => p.id)).toContain(enPreparacion);
  });
});

describe('F6 · cambiar el estado de un pedido', () => {
  test('CA-5: la barista avanza un pedido hasta entregarlo', async () => {
    const id = await crearPedido(4);

    for (const estado of ['EN_PREPARACION', 'LISTO', 'ENTREGADO']) {
      const res = await cambiar(id, estado);
      expect(res.errors, estado).toBeUndefined();
      expect(res.data?.cambiarEstadoPedido).toEqual({ id, estado });
    }
  });

  test('CA-6: el admin cancela un pedido pendiente', async () => {
    const id = await crearPedido();

    const res = await cambiar(id, 'CANCELADO', admin);

    expect(res.data?.cambiarEstadoPedido.estado).toBe('CANCELADO');
    expect(await estadoEnLaBase(id)).toBe('cancelado');
  });

  test.each([
    ['abierto', 'LISTO', 'No se puede pasar un pedido de PENDIENTE a LISTO.'],
    ['preparando', 'CANCELADO', 'No se puede pasar un pedido de EN_PREPARACION a CANCELADO.'],
    ['entregado', 'PENDIENTE', 'No se puede pasar un pedido de ENTREGADO a PENDIENTE.'],
    ['listo', 'LISTO', 'No se puede pasar un pedido de LISTO a LISTO.'],
  ])('CA-7: %s → %s es inválida', async (actual, pedido, mensaje) => {
    const id = await crearPedido();
    await ponerEstado(id, actual);

    const res = await cambiar(id, pedido);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe(mensaje);
    expect(await estadoEnLaBase(id)).toBe(actual);
  });

  test('CA-8: sólo barista y admin cambian estados', async () => {
    const id = await crearPedido();

    expect(codigo(await cambiar(id, 'EN_PREPARACION', contextoAnonimo()))).toBe('UNAUTHENTICATED');
    expect(codigo(await cambiar(id, 'EN_PREPARACION', cliente))).toBe('FORBIDDEN');
    expect(codigo(await cambiar(id, 'EN_PREPARACION', mozo))).toBe('FORBIDDEN');
    expect(await estadoEnLaBase(id)).toBe('abierto');
  });

  test.each(['999999', 'abc'])('CA-9: un pedido inexistente (%s) da NOT_FOUND', async (id) => {
    const res = await cambiar(id, 'EN_PREPARACION');

    expect(codigo(res)).toBe('NOT_FOUND');
    expect(res.errors?.[0].message).toBe('El pedido no existe.');
  });
});

describe('F6 · pedidos de una mesa por rol (falla 30)', () => {
  const PEDIDOS_DE_LA_MESA = `query PedidosDeLaMesa($id: ID!, $estado: EstadoPedido) {
    pedido(id: $id) { estado mesa { numero pedidos(estado: $estado) { id total } } }
  }`;

  test('CA-10: el personal ve los pedidos de la mesa filtrados por estado', async () => {
    const pendiente = await crearPedido(3);
    const listo = await crearPedido(3);
    await db.query("UPDATE pedidos SET estado = 'entregado' WHERE mesa_id = 3 AND id NOT IN ($1, $2)", [
      Number(pendiente),
      Number(listo),
    ]);
    await ponerEstado(listo, 'listo');

    const res = await ejecutar<{ pedido: { mesa: { pedidos: { id: string }[] } } }>(
      servidor,
      PEDIDOS_DE_LA_MESA,
      { id: pendiente, estado: 'LISTO' },
      mozo
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.pedido.mesa.pedidos.map((p) => p.id)).toEqual([listo]);
  });

  test('CA-11: una query pública no llega a los pedidos de otros clientes', async () => {
    const mio = await crearPedido(3);
    await crearPedido(3);

    const res = await ejecutar(servidor, PEDIDOS_DE_LA_MESA, { id: mio }, contextoAnonimo());

    expect(codigo(res)).toBe('UNAUTHENTICATED');
    expect(res.errors?.[0].path).toEqual(['pedido', 'mesa', 'pedidos']);
    expect(JSON.stringify(res.data)).not.toMatch(/total/);
  });
});
