/**
 * F5 · pedido(id) público (openspec/changes/f5-seguir-pedido).
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, contextoAnonimo, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

const CREAR = `mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }`;
const SEGUIR = `
  query SeguirPedido($id: ID!) {
    pedido(id: $id) { estado total mesa { numero } items { producto { nombre } cantidad subtotal } }
  }`;

async function crearPedido(input: unknown): Promise<string> {
  const res = await ejecutar<{ crearPedido: { id: string } }>(servidor, CREAR, { input });
  const id = res.data?.crearPedido.id;
  if (!id) throw new Error(`no se pudo crear el pedido: ${JSON.stringify(res.errors)}`);
  return id;
}

let idTp3 = '';
let idBarra = '';

beforeAll(async () => {
  await inicializarBase();
  idTp3 = await crearPedido({ mesaId: 4, items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }] });
  idBarra = await crearPedido({ items: [{ productoId: '20', cantidad: 1 }] });
});

describe('F5 · seguir un pedido', () => {
  test('CA-1: un cliente sin sesión sigue su pedido con estado, total e ítems', async () => {
    const res = await ejecutar(servidor, SEGUIR, { id: idTp3 }, contextoAnonimo());

    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({
      pedido: {
        estado: 'PENDIENTE',
        total: 17220,
        mesa: { numero: 4 },
        items: [
          { producto: { nombre: 'Espresso Mediano Colombia' }, cantidad: 2, subtotal: 14720 },
          { producto: { nombre: 'Muffin de chocolate' }, cantidad: 1, subtotal: 2500 },
        ],
      },
    });
  });

  test('CA-2: el estado refleja el avance del pedido', async () => {
    const id = await crearPedido({ items: [{ productoId: '1', cantidad: 1 }] });
    await db.query("UPDATE pedidos SET estado = 'listo' WHERE id = $1", [Number(id)]);

    const res = await ejecutar(servidor, 'query Estado($id: ID!) { pedido(id: $id) { estado } }', { id });

    expect(res.data).toEqual({ pedido: { estado: 'LISTO' } });
  });

  test('CA-3: trae la mesa, o null si es para retirar en la barra', async () => {
    const MESA = 'query Mesa($id: ID!) { pedido(id: $id) { mesa { numero } } }';

    expect((await ejecutar(servidor, MESA, { id: idTp3 })).data).toEqual({ pedido: { mesa: { numero: 4 } } });
    expect((await ejecutar(servidor, MESA, { id: idBarra })).data).toEqual({ pedido: { mesa: null } });
  });

  test.each(['999999', 'abc', '0'])('CA-4: un pedido inexistente o con id inválido (%s) da NOT_FOUND', async (id) => {
    const res = await ejecutar(servidor, SEGUIR, { id });

    expect(codigo(res)).toBe('NOT_FOUND');
    expect(res.errors?.[0].message).toBe('El pedido no existe.');
    expect(res.data).toEqual({ pedido: null });
  });

  test('CA-5: devuelve sólo los campos pedidos', async () => {
    const res = await ejecutar(servidor, 'query Estado($id: ID!) { pedido(id: $id) { estado } }', { id: idBarra });

    expect(res.data).toEqual({ pedido: { estado: 'PENDIENTE' } });
  });
});
