import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import * as db from '../src/db';
import { crearServidor } from '../src/graphql/servidor';
import { app, prepararBase } from './helpers';
import { gql, CREAR } from './helpers/seguridad';

async function enProduccion(query: string) {
  const r = await crearServidor('production').executeOperation({ query });
  assert.ok(r.body.kind === 'single');
  return r.body.singleResult.errors ?? [];
}

const creados: string[] = [];

describe('Seguridad · GraphQL', () => {
  before(prepararBase);
  after(async () => {
    for (const id of creados) await db.query('DELETE FROM pedidos WHERE id = $1', [id]);
  });

  test('CA-8: sin introspección en producción (falla 25)', async () => {
    const [error] = await enProduccion('{ __schema { types { name } } }');
    assert.equal(error?.extensions?.code, 'GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-9: rechaza más de 10 alias (falla 26)', async () => {
    const campos = Array.from({ length: 11 }, (_, i) => `a${i}: productos { id }`).join(' ');
    assert.equal((await gql(`{ ${campos} }`)).codigo, 'GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-10: rechaza 7 niveles (falla 27)', async () => {
    const r = await gql('{ pedido(id: 1) { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } } }');
    assert.equal(r.codigo, 'GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-11: rechaza una consulta costosa (falla 28)', async () => {
    const r = await gql('{ pedidos(limite: 50) { items { producto { id nombre precio variedad { nombre } } } } }');
    assert.equal(r.codigo, 'TOO_MANY_REQUESTS');
  });

  test('CA-12: rechaza un arreglo de operaciones (falla 29)', async () => {
    const res = await request(app).post('/graphql').send([{ query: '{ yo { id } }' }, { query: '{ yo { id } }' }]);
    assert.equal(res.status, 400);
  });

  test('CA-13: un anónimo no ve los pedidos de la mesa (falla 30)', async () => {
    const menu = await gql<{ productos: { id: string }[] }>('{ productos { id } }');
    const nuevo = await gql<{ crearPedido: { id: string } }>(CREAR, {
      i: { mesaId: 1, items: [{ productoId: menu.data.productos[0].id, cantidad: 1 }] },
    });
    const { id } = nuevo.data.crearPedido;
    creados.push(id);
    const r = await gql('query P($id: ID!) { pedido(id: $id) { mesa { pedidos { id } } } }', { id });
    assert.match(String(r.codigo), /^(UNAUTHENTICATED|FORBIDDEN)$/);
  });

  test('CA-14: sin sugerencias en producción (falla 31)', async () => {
    const [error] = await enProduccion('mutation { cambiarRo }');
    assert.ok(error);
    assert.doesNotMatch(error.message, /Did you mean|cambiarRol/);
  });

  test('CA-15: rechaza un body de más de 100 KB (falla 32)', async () => {
    const res = await request(app).post('/graphql').send({ query: `{ yo { id } } #${'a'.repeat(150_000)}` });
    assert.equal(res.status, 413);
  });
});