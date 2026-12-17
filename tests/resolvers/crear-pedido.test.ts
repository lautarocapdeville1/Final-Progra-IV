/**
 * F4 · crearPedido (openspec/changes/f4-crear-pedido).
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, ejecutar } from '../helpers/graphql';

const CREAR_PEDIDO = `
  mutation CrearPedido($input: NuevoPedidoInput!) {
    crearPedido(input: $input) {
      id
      estado
      total
      creadoEn
      mesa { id numero }
      items { producto { id nombre } cantidad subtotal }
    }
  }`;

interface PedidoResp {
  id: string;
  estado: string;
  total: number;
  creadoEn: string;
  mesa: { id: string; numero: number } | null;
  items: { producto: { id: string; nombre: string }; cantidad: number; subtotal: number }[];
}

const servidor = crearServidor();
const EJEMPLO_TP3 = { mesaId: 4, items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }] };

function crear(input: unknown) {
  return ejecutar<{ crearPedido: PedidoResp }>(servidor, CREAR_PEDIDO, { input });
}

async function contarPedidosEItems(): Promise<{ pedidos: number; items: number }> {
  const { rows } = await db.query<{ pedidos: number; items: number }>(
    'SELECT (SELECT count(*) FROM pedidos)::int AS pedidos, (SELECT count(*) FROM pedido_items)::int AS items'
  );
  return rows[0];
}

beforeAll(async () => {
  await inicializarBase();
});

describe('F4 · crearPedido', () => {
  test('CA-1: crea el pedido de ejemplo del TP3 en PENDIENTE con total 17220 y mesa 4', async () => {
    const res = await crear(EJEMPLO_TP3);

    expect(res.errors).toBeUndefined();
    expect(res.data?.crearPedido).toMatchObject({ estado: 'PENDIENTE', total: 17220, mesa: { numero: 4 } });
    expect(res.data?.crearPedido.id).toMatch(/^\d+$/);
  });

  test('CA-2: sin mesaId el pedido es para retirar en la barra (mesa null)', async () => {
    const res = await crear({ items: [{ productoId: '19', cantidad: 1 }] });

    expect(res.errors).toBeUndefined();
    expect(res.data?.crearPedido).toMatchObject({ mesa: null, total: 2500, estado: 'PENDIENTE' });
  });

  test('CA-3: devuelve los ítems con producto y subtotal, y la fecha en ISO 8601', async () => {
    const res = await crear(EJEMPLO_TP3);
    const pedido = res.data?.crearPedido;

    expect(pedido?.items).toEqual([
      { producto: { id: '5', nombre: 'Espresso Mediano Colombia' }, cantidad: 2, subtotal: 14720 },
      { producto: { id: '19', nombre: 'Muffin de chocolate' }, cantidad: 1, subtotal: 2500 },
    ]);
    expect(new Date(pedido?.creadoEn ?? '').toISOString()).toBe(pedido?.creadoEn);
  });

  test.each([0, 21, -3])('CA-4: rechaza cantidad %i con BAD_USER_INPUT', async (cantidad) => {
    const res = await crear({ mesaId: 1, items: [{ productoId: '1', cantidad }] });

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('La cantidad debe estar entre 1 y 20');
  });

  test.each([0, 21])('CA-5: rechaza un pedido con %i ítems', async (cantidadDeItems) => {
    const items = Array.from({ length: cantidadDeItems }, () => ({ productoId: '1', cantidad: 1 }));

    const res = await crear({ items });

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('El pedido debe tener entre 1 y 20 ítems.');
  });

  test('CA-6: rechaza una mesa inexistente', async () => {
    const res = await crear({ mesaId: 99, items: [{ productoId: '1', cantidad: 1 }] });

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('La mesa no existe.');
  });

  test('CA-7: rechaza productos inexistentes, con id inválido o dados de baja', async () => {
    const { rows } = await db.query<{ id: number }>(
      "INSERT INTO productos (nombre, tipo, precio_base, activo) VALUES ('Medialuna de baja', 'pasteleria', 800, false) RETURNING id"
    );

    for (const productoId of ['9999', 'abc', String(rows[0].id)]) {
      const res = await crear({ items: [{ productoId, cantidad: 1 }] });
      expect(codigo(res), productoId).toBe('BAD_USER_INPUT');
      expect(res.errors?.[0].message).toBe('Uno de los productos no existe.');
    }
  });

  test('CA-8: un pedido rechazado no deja nada guardado', async () => {
    const antes = await contarPedidosEItems();

    await crear({ mesaId: 1, items: [{ productoId: '1', cantidad: 0 }] });
    await crear({ mesaId: 99, items: [{ productoId: '1', cantidad: 1 }] });
    await crear({ mesaId: 1, items: [{ productoId: '1', cantidad: 1 }, { productoId: '9999', cantidad: 1 }] });

    expect(await contarPedidosEItems()).toEqual(antes);
  });

  test('CA-9: una cantidad decimal o un precio enviado por el cliente se rechazan', async () => {
    const decimal = await crear({ items: [{ productoId: '1', cantidad: 1.5 }] });
    const conPrecio = await crear({ items: [{ productoId: '1', cantidad: 1, precio: 1 }] });

    expect(codigo(decimal)).toBe('BAD_USER_INPUT');
    expect(codigo(conPrecio)).toBe('BAD_USER_INPUT');
  });
});
