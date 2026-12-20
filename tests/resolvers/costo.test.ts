import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, contextoCon, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();
const mozo = contextoCon('mozo');

const CUERPO_PESADO = 'id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre precio } }';

beforeAll(async () => {
  await inicializarBase();
  for (let i = 0; i < 25; i += 1) {
    await db.query('INSERT INTO comentarios (autor, texto, calificacion) VALUES ($1, $2, $3)', ['Test', `Reseña ${i}`, 5]);
  }
});

describe('Falla 28 · paginación', () => {
  test('CA-7: limite y desplazamiento recortan la lista', async () => {
    const primera = await ejecutar<{ productos: { id: string }[] }>(servidor, '{ productos(limite: 5) { id } }');
    const final = await ejecutar<{ productos: { id: string }[] }>(
      servidor,
      '{ productos(limite: 5, desplazamiento: 18) { id } }'
    );

    expect(primera.errors).toBeUndefined();
    expect(primera.data?.productos).toHaveLength(5);
    expect(final.data?.productos).toHaveLength(2);
  });

  test('CA-8: sin argumentos se devuelven como máximo 20', async () => {
    const res = await ejecutar<{ resenas: { id: string }[] }>(servidor, '{ resenas { id } }');

    expect(res.errors).toBeUndefined();
    expect(res.data?.resenas).toHaveLength(20);
  });

  test.each([
    ['limite: 0', 'El límite debe estar entre 1 y 50.'],
    ['limite: 51', 'El límite debe estar entre 1 y 50.'],
    ['desplazamiento: -1', 'El desplazamiento no puede ser negativo.'],
  ])('CA-9: %s se rechaza con BAD_USER_INPUT', async (argumento, mensaje) => {
    const res = await ejecutar(servidor, `{ productos(${argumento}) { id } }`);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe(mensaje);
  });
});

describe('Falla 28 · límite de costo', () => {
  test('CA-10: con el límite por defecto la operación pesada se ejecuta', async () => {
    const res = await ejecutar(servidor, `{ pedidos { ${CUERPO_PESADO} } }`, {}, mozo);

    expect(codigo(res)).not.toBe('GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-10: con limite 50 se rechaza', async () => {
    const res = await ejecutar(servidor, `{ pedidos(limite: 50) { ${CUERPO_PESADO} } }`, {}, mozo);

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera el costo máximo permitido.');
    expect(res.data).toBeFalsy();
  });

  test('CA-10: el limite en una variable se evalúa en el peor caso', async () => {
    const res = await ejecutar(
      servidor,
      `query Lista($l: Int) { pedidos(limite: $l) { ${CUERPO_PESADO} } }`,
      { l: 5 },
      mozo
    );

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera el costo máximo permitido.');
  });

  test('CA-10: esconder el cuerpo en un fragmento no esquiva el límite', async () => {
    const res = await ejecutar(
      servidor,
      `{ pedidos(limite: 50) { ...Cuerpo } } fragment Cuerpo on Pedido { ${CUERPO_PESADO} }`,
      {},
      mozo
    );

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera el costo máximo permitido.');
  });
});