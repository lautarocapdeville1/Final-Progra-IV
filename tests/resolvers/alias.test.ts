import { describe, expect, test } from 'vitest';

import { crearServidor } from '../../src/graphql/servidor';
import { rateLimitLogin } from '../../src/seguridad/rateLimitLogin';
import { codigo, contextoAnonimo, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

function conAlias(cantidad: number): string {
  const campos = Array.from({ length: cantidad }, (_, i) => `a${i}: __typename`).join(' ');
  return `query { ${campos} }`;
}

describe('Falla 26 · límite de alias', () => {
  test('CA-3: hasta 10 alias se aceptan', async () => {
    const res = await ejecutar(servidor, conAlias(10));

    expect(res.errors).toBeUndefined();
    expect(Object.keys(res.data ?? {})).toHaveLength(10);
  });

  test('CA-4: 11 alias se rechazan con GRAPHQL_VALIDATION_FAILED', async () => {
    const res = await ejecutar(servidor, conAlias(11));

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera el máximo de 10 alias.');
    expect(res.data).toBeFalsy();
  });

  test('CA-4: 11 login con alias no ejecutan ningún intento', async () => {
    const contexto = contextoAnonimo('10.9.9.9');
    const logins = Array.from({ length: 11 }, (_, i) => `l${i}: login(usuario: "mozo", contrasena: "mala${i}") { id }`);

    const res = await ejecutar(servidor, `mutation { ${logins.join(' ')} }`, {}, contexto);

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(contexto.registro.iniciadas).toHaveLength(0);
    expect(rateLimitLogin.consultar('10.9.9.9', 'mozo').bloqueado).toBe(false);
  });
});