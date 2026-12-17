/**
 * F4 · crearPedido por HTTP (openspec/changes/f4-crear-pedido, CA-10).
 */
import request from 'supertest';
import { beforeAll, describe, expect, test } from 'vitest';

import app from '../../src/app';
import { inicializarBase } from '../../src/inicializar';

beforeAll(async () => {
  await inicializarBase();
});

describe('F4 · crearPedido por POST /graphql', () => {
  test('CA-10: la operación CrearPedido del ejemplo responde como en la consigna', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        operationName: 'CrearPedido',
        query: `mutation CrearPedido($input: NuevoPedidoInput!) {
          crearPedido(input: $input) { id estado total mesa { numero } }
        }`,
        variables: { input: { mesaId: 4, items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }] } },
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: { crearPedido: { id: expect.stringMatching(/^\d+$/), estado: 'PENDIENTE', total: 17220, mesa: { numero: 4 } } },
    });
  });
});
