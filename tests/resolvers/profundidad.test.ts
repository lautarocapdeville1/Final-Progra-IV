import { beforeAll, describe, expect, test } from 'vitest';

import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, contextoCon, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();
const mozo = contextoCon('mozo');

const SEIS_NIVELES = '{ pedido(id: "1") { mesa { pedidos { mesa { pedidos { id } } } } } }';
const SIETE_NIVELES = '{ pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } } }';
const SIETE_CON_FRAGMENTO = `
  query { pedido(id: "1") { mesa { pedidos { mesa { pedidos { ...Resto } } } } } }
  fragment Resto on Pedido { mesa { numero } }`;

beforeAll(async () => {
  await inicializarBase();
});

describe('Falla 27 · límite de profundidad', () => {
  test('CA-5: 6 niveles pasan la validación', async () => {
    const res = await ejecutar(servidor, SEIS_NIVELES, {}, mozo);

    expect(codigo(res)).not.toBe('GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-6: 7 niveles se rechazan', async () => {
    const res = await ejecutar(servidor, SIETE_NIVELES, {}, mozo);

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera la profundidad máxima de 6 niveles.');
    expect(res.data).toBeFalsy();
  });

  test('CA-6: esconder el último tramo en un fragmento no esquiva el límite', async () => {
    const res = await ejecutar(servidor, SIETE_CON_FRAGMENTO, {}, mozo);

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.errors?.[0].message).toBe('La operación supera la profundidad máxima de 6 niveles.');
  });

  test('CA-6: __typename no suma niveles', async () => {
    const res = await ejecutar(servidor, '{ pedido(id: "1") { mesa { pedidos { mesa { pedidos { id __typename } } } } } }', {}, mozo);

    expect(codigo(res)).not.toBe('GRAPHQL_VALIDATION_FAILED');
  });
});