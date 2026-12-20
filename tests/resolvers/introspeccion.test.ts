import { describe, expect, test } from 'vitest';

import { crearServidor } from '../../src/graphql/servidor';
import { codigo, ejecutar } from '../helpers/graphql';

describe('Falla 25 · introspección cerrada en producción', () => {
  test('CA-1: __schema se rechaza en producción y no filtra tipos', async () => {
    const res = await ejecutar(crearServidor('production'), '{ __schema { types { name } } }');

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.data).toBeFalsy();
    expect(JSON.stringify(res)).not.toMatch(/Mutation|Pedido|probarConexion/);
  });

  test('CA-1: __type se rechaza en producción', async () => {
    const res = await ejecutar(crearServidor('production'), '{ __type(name: "Mutation") { fields { name } } }');

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(JSON.stringify(res)).not.toMatch(/probarConexion|cambiarRol/);
  });

  test('CA-2: fuera de producción la introspección sigue disponible', async () => {
    const res = await ejecutar<{ __schema: { queryType: { name: string } } }>(
      crearServidor('development'),
      '{ __schema { queryType { name } } }'
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.__schema.queryType.name).toBe('Query');
  });

  test('CA-2: __typename sigue funcionando en producción', async () => {
    const res = await ejecutar(crearServidor('production'), '{ __typename }');

    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ __typename: 'Query' });
  });
});