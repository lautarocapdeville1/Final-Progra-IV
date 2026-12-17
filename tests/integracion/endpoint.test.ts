/**
 * F1 · Endpoint único POST /graphql (openspec/changes/f1-endpoint-graphql).
 */
import crypto from 'crypto';
import request from 'supertest';
import { describe, expect, test } from 'vitest';

import app from '../../src/app';
import { sesiones } from '../../src/middleware/sesion';

const SALUD = 'query Salud { __typename }';

/** Crea una sesión directamente en el almacén y devuelve su cookie. */
function sesionDePrueba(): { id: string; cookie: string } {
  const id = crypto.randomBytes(32).toString('hex');
  const ahora = Date.now();
  sesiones.set(id, {
    usuario: { id: 99, username: 'barista', rol: 'barista', nombre: 'Barista' },
    creadaEn: ahora,
    expiraEn: ahora + 60_000,
    csrfToken: 'token',
  });
  return { id, cookie: `sid=${id}` };
}

describe('F1 · endpoint único POST /graphql', () => {
  test('CA-1: una query por POST responde 200 con data', async () => {
    const res = await request(app).post('/graphql').set('Content-Type', 'application/json').send({ query: SALUD });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ __typename: 'Query' });
    expect(res.body.errors).toBeUndefined();
  });

  test('CA-2: una query por GET se rechaza con 405', async () => {
    const res = await request(app).get('/graphql').query({ query: '{ __typename }' });

    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe('POST');
    expect(res.body.data).toBeUndefined();
  });

  test('CA-3: una mutación por GET nunca se ejecuta', async () => {
    const { id, cookie } = sesionDePrueba();

    const res = await request(app)
      .get('/graphql')
      .set('Cookie', cookie)
      .set('apollo-require-preflight', 'true')
      .query({ query: 'mutation { logout }' });

    expect(res.status).toBe(405);
    expect(sesiones.has(id)).toBe(true);
  });

  test('CA-4: un POST text/plain (CSRF) se rechaza con 400', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'text/plain')
      .send(JSON.stringify({ query: SALUD }));

    expect(res.status).toBe(400);
    expect(res.body?.data?.__typename).toBeUndefined();
  });

  test('CA-9: GET /api/salud sigue respondiendo', async () => {
    const res = await request(app).get('/api/salud');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
