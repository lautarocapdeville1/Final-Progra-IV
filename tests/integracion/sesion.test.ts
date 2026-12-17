/**
 * F8 · La cookie de sesión de punta a punta por HTTP (CA-9).
 */
import request from 'supertest';
import { beforeAll, describe, expect, test } from 'vitest';

import app from '../../src/app';
import { inicializarBase } from '../../src/inicializar';

function graphql(agente: ReturnType<typeof request.agent>, query: string, variables: Record<string, unknown> = {}) {
  return agente.post('/graphql').set('Content-Type', 'application/json').send({ query, variables });
}

beforeAll(async () => {
  await inicializarBase();
});

describe('F8 · cookie de sesión por POST /graphql', () => {
  test('CA-9: login, yo, logout y yo de nuevo', async () => {
    const agente = request.agent(app);

    const login = await graphql(
      agente,
      'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { usuario rol } }',
      { u: 'valentina', c: 'origen2024' }
    );
    const cookie = String(login.headers['set-cookie'] ?? '');

    expect(login.body.data).toEqual({ login: { usuario: 'valentina', rol: 'ADMIN' } });
    expect(cookie).toMatch(/sid=[0-9a-f]{64}/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);

    expect((await graphql(agente, 'query Yo { yo { usuario } }')).body.data).toEqual({ yo: { usuario: 'valentina' } });

    const logout = await graphql(agente, 'mutation Logout { logout }');
    expect(logout.body.data).toEqual({ logout: true });
    expect(String(logout.headers['set-cookie'] ?? '')).toMatch(/sid=;/);

    expect((await graphql(agente, 'query Yo { yo { usuario } }')).body.data).toEqual({ yo: null });
  });
});
