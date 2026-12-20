import request from 'supertest';
import { describe, expect, test } from 'vitest';

import app from '../../src/app';
import { rateLimitLogin } from '../../src/seguridad/rateLimitLogin';

const SALUD = '{ __typename }';

function enviar(cuerpo: unknown) {
  return request(app).post('/graphql').set('Content-Type', 'application/json').send(JSON.stringify(cuerpo));
}

describe('Falla 29 · batching deshabilitado', () => {
  test('CA-11: un arreglo de operaciones se rechaza con 400', async () => {
    const res = await enviar([{ query: SALUD }, { query: SALUD }]);

    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/"__typename"\s*:\s*"Query"/);
  });

  test('CA-12: un arreglo de logins no ejecuta ningún intento', async () => {
    const logins = Array.from({ length: 6 }, (_, i) => ({
      query: `mutation { login(usuario: "mozo", contrasena: "mala${i}") { id } }`,
    }));

    const res = await enviar(logins);

    // Si se hubieran ejecutado, 6 fallos bloquearían la cuenta (el límite es 5).
    expect(res.status).toBe(400);
    expect(rateLimitLogin.consultar('127.0.0.1', 'mozo').bloqueado).toBe(false);
  });

  test('CA-13: una operación sola sigue funcionando', async () => {
    const res = await enviar({ query: SALUD });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ __typename: 'Query' });
  });
});