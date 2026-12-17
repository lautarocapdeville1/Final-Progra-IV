/**
 * F8 · Sesión: login, logout y yo (openspec/changes/f8-sesion).
 */
import { buildSchema, isObjectType } from 'graphql';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { typeDefs } from '../../src/graphql/esquema';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { rateLimitLogin } from '../../src/seguridad/rateLimitLogin';
import { codigo, contextoAnonimo, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

const LOGIN = `mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }
}`;

function login(usuario: string, contrasena: string, contexto = contextoAnonimo()) {
  return ejecutar<{ login: { id: string; usuario: string; rol: string } }>(servidor, LOGIN, { usuario, contrasena }, contexto);
}

beforeAll(async () => {
  await inicializarBase();
});

beforeEach(() => {
  rateLimitLogin.reiniciar();
});

describe('F8 · login', () => {
  test('CA-1: un login correcto devuelve el usuario e inicia la sesión', async () => {
    const contexto = contextoAnonimo();

    const res = await login('barista', 'cafe123', contexto);

    expect(res.errors).toBeUndefined();
    expect(res.data?.login).toMatchObject({ usuario: 'barista', rol: 'BARISTA' });
    expect(contexto.registro.iniciadas).toEqual([
      { id: Number(res.data?.login.id), username: 'barista', rol: 'barista', nombre: 'Barista' },
    ]);
  });

  test('CA-2: mismo error para contraseña mala y usuario inexistente', async () => {
    const contexto = contextoAnonimo();

    const malaClave = await login('barista', 'incorrecta', contexto);
    const inexistente = await login('no-existe', 'cafe123', contexto);

    expect(malaClave.errors).toEqual(inexistente.errors);
    expect(codigo(malaClave)).toBe('UNAUTHENTICATED');
    expect(malaClave.errors?.[0].message).toBe('Usuario o contraseña incorrectos.');
    expect(contexto.registro.iniciadas).toEqual([]);
  });

  test.each([
    ['', 'cafe123'],
    ['barista', ''],
    ['x'.repeat(51), 'cafe123'],
    ['barista', 'x'.repeat(101)],
  ])('CA-3: credenciales con formato inválido (%#)', async (usuario, contrasena) => {
    const res = await login(usuario, contrasena);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('Falta usuario o contraseña.');
  });

  test('CA-4: el tipo Usuario y la respuesta no exponen la contraseña', async () => {
    const tipo = buildSchema(typeDefs('production').join('\n')).getType('Usuario');
    if (!isObjectType(tipo)) throw new Error('Usuario no es un tipo objeto');

    const res = await login('barista', 'cafe123');

    expect(Object.keys(tipo.getFields())).not.toContain('contrasena');
    expect(JSON.stringify(res)).not.toMatch(/\$2[aby]\$|cafe123|password/);
  });
});

describe('F8 · límite de intentos por login', () => {
  test('CA-5: después de 5 fallos se bloquea, aunque la contraseña sea correcta', async () => {
    for (let i = 0; i < 5; i++) {
      expect(codigo(await login('barista', `mala-${i}`))).toBe('UNAUTHENTICATED');
    }

    const res = await login('barista', 'cafe123');

    expect(codigo(res)).toBe('TOO_MANY_REQUESTS');
    expect(res.errors?.[0].message).toBe('Demasiados intentos. Probá de nuevo en unos minutos.');
  });

  test('CA-6: los alias se cortan en el primer login fallido y ese intento cuenta', async () => {
    const alias = Array.from({ length: 8 }, (_, i) => `l${i}: login(usuario: "mozo", contrasena: "mala-${i}") { id }`);

    const res = await ejecutar(servidor, `mutation MuchosLogins { ${alias.join('\n')} }`);

    expect(res.data).toBeNull();
    expect((res.errors ?? []).map((e) => [e.path?.[0], e.extensions?.code])).toEqual([['l0', 'UNAUTHENTICATED']]);

    // Se contó un intento: con 4 fallos más la cuenta queda bloqueada.
    for (let i = 0; i < 4; i++) await login('mozo', `otra-${i}`);
    expect(codigo(await login('mozo', 'mozo123'))).toBe('TOO_MANY_REQUESTS');
  });

  test('CA-6b: una cuenta bloqueada sigue bloqueada aunque se usen alias', async () => {
    for (let i = 0; i < 5; i++) await login('mozo', `mala-${i}`);
    const contexto = contextoAnonimo();

    const res = await ejecutar(
      servidor,
      `mutation MuchosLogins {
        a: login(usuario: "mozo", contrasena: "mala") { id }
        b: login(usuario: "mozo", contrasena: "mozo123") { id }
      }`,
      {},
      contexto
    );

    expect((res.errors ?? []).map((e) => [e.path?.[0], e.extensions?.code])).toEqual([['a', 'TOO_MANY_REQUESTS']]);
    expect(contexto.registro.iniciadas).toEqual([]);
  });
});

describe('F8 · yo y logout', () => {
  test('CA-7: yo devuelve null sin sesión y el usuario con sesión', async () => {
    const YO = 'query Yo { yo { usuario rol } }';
    const admin = {
      ...contextoAnonimo(),
      usuario: { id: 1, username: 'valentina', rol: 'admin' as const, nombre: 'Valentina' },
    };

    expect((await ejecutar(servidor, YO, {}, contextoAnonimo())).data).toEqual({ yo: null });
    expect((await ejecutar(servidor, YO, {}, admin)).data).toEqual({ yo: { usuario: 'valentina', rol: 'ADMIN' } });
  });

  test('CA-8: logout cierra la sesión y devuelve true', async () => {
    const contexto = contextoAnonimo();

    const res = await ejecutar(servidor, 'mutation Logout { logout }', {}, contexto);

    expect(res.data).toEqual({ logout: true });
    expect(contexto.registro.cerradas).toBe(1);
  });
});
