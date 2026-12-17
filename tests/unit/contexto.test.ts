/**
 * F1 · contexto de GraphQL con el usuario de la sesión.
 */
import crypto from 'crypto';
import type { Request, Response } from 'express';
import { describe, expect, test } from 'vitest';

import { crearContexto } from '../../src/graphql/contexto';
import { sesiones } from '../../src/middleware/sesion';

function peticion(cookie?: string): Request {
  const req = { headers: cookie ? { cookie } : {}, ip: '10.0.0.1' };
  return req as unknown as Request;
}

const respuesta = {} as unknown as Response;

describe('F1 · contexto', () => {
  test('CA-5: sin cookie de sesión el usuario es null', async () => {
    const contexto = await crearContexto({ req: peticion(), res: respuesta });

    expect(contexto.usuario).toBeNull();
    expect(contexto.ip).toBe('10.0.0.1');
  });

  test('CA-5: con una cookie que no corresponde a ninguna sesión el usuario es null', async () => {
    const contexto = await crearContexto({ req: peticion('sid=inventada'), res: respuesta });

    expect(contexto.usuario).toBeNull();
  });

  test('CA-6: con una sesión válida el contexto trae su usuario', async () => {
    const id = crypto.randomBytes(32).toString('hex');
    const usuario = { id: 2, username: 'barista', rol: 'barista' as const, nombre: 'Barista' };
    sesiones.set(id, { usuario, creadaEn: Date.now(), expiraEn: Date.now() + 60_000, csrfToken: 't' });

    const contexto = await crearContexto({ req: peticion(`sid=${id}`), res: respuesta });

    expect(contexto.usuario).toEqual(usuario);
  });
});
