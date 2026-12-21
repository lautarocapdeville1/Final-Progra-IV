import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { rateLimitLogin } from '../../src/seguridad/rateLimitLogin';
import * as pedidos from '../../src/services/pedidos.service';
import { codigo, contextoAnonimo, contextoCon, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

const CREAR_PEDIDO = `
  mutation CrearPedido($input: NuevoPedidoInput!) {
    crearPedido(input: $input) { id }
  }
`;
const LOGIN = 'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }';
const CUERPO_PESADO = 'id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre precio } }';

beforeAll(async () => {
  await inicializarBase();
});

beforeEach(() => {
  rateLimitLogin.reiniciar();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('TPFINAL-46 · tabla de códigos de error', () => {
  test('CA-1: la cantidad 0 se rechaza con BAD_USER_INPUT', async () => {
    const res = await ejecutar(servidor, CREAR_PEDIDO, { input: { items: [{ productoId: '5', cantidad: 0 }] } });

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('La cantidad debe estar entre 1 y 20');
    expect(res.errors?.[0].path).toEqual(['crearPedido']);
    expect(res.data).toBeFalsy();
  });

  test('CA-2: un pedido inexistente responde NOT_FOUND', async () => {
    const res = await ejecutar(servidor, '{ pedido(id: "999999") { id } }');

    expect(codigo(res)).toBe('NOT_FOUND');
    expect(res.errors?.[0].message).toBe('El pedido no existe.');
  });

  test('CA-3: un anónimo que pide la lista de pedidos recibe UNAUTHENTICATED', async () => {
    const res = await ejecutar(servidor, '{ pedidos { id } }', {}, contextoAnonimo());

    expect(codigo(res)).toBe('UNAUTHENTICATED');
    expect(res.errors?.[0].message).toBe('Necesitás iniciar sesión.');
  });

  test('CA-4: un cliente que pide la lista de pedidos recibe FORBIDDEN', async () => {
    const res = await ejecutar(servidor, '{ pedidos { id } }', {}, contextoCon('cliente'));

    expect(codigo(res)).toBe('FORBIDDEN');
    expect(res.errors?.[0].message).toBe('No tenés permisos para esta operación.');
  });

  test('CA-5: el sexto login fallido seguido responde TOO_MANY_REQUESTS', async () => {
    const contexto = contextoAnonimo('10.46.0.5');
    const intento = () => ejecutar(servidor, LOGIN, { u: 'nadie_46', c: 'incorrecta' }, contexto);

    for (let i = 0; i < 5; i += 1) {
      expect(codigo(await intento())).toBe('UNAUTHENTICATED');
    }
    const sexto = await intento();

    expect(codigo(sexto)).toBe('TOO_MANY_REQUESTS');
    expect(sexto.errors?.[0].message).toBe('Demasiados intentos. Probá de nuevo en unos minutos.');
  });

  test('CA-6: el costo excedido responde TOO_MANY_REQUESTS', async () => {
    const res = await ejecutar(servidor, `{ pedidos(limite: 50) { ${CUERPO_PESADO} } }`, {}, contextoCon('mozo'));

    expect(codigo(res)).toBe('TOO_MANY_REQUESTS');
    expect(res.errors?.[0].message).toBe('La operación supera el costo máximo permitido.');
    expect(res.data).toBeFalsy();
  });

  test('CA-7: un error no previsto responde INTERNAL_SERVER_ERROR genérico', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(pedidos, 'obtener').mockRejectedValue(new Error('relation "pedidos" does not exist'));

    const res = await ejecutar(servidor, '{ pedido(id: "1") { id } }');

    expect(codigo(res)).toBe('INTERNAL_SERVER_ERROR');
    expect(res.errors?.[0].message).toBe('Error interno del servidor.');
    expect(JSON.stringify(res.errors)).not.toMatch(/relation|pedidos|stacktrace/);
  });
});