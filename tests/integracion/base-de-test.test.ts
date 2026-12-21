import { describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { inicializarBase } from '../../src/inicializar';

describe('base de datos de test', () => {
  test('npm test usa PGlite en memoria, sin Docker', () => {
    expect(db.motor()).toBe('pglite');
  });

  test('la base en memoria tiene el esquema y se puede cargar el catálogo', async () => {
    await inicializarBase();
    const { rows } = await db.query<{ productos: number; usuarios: number }>(
      'SELECT (SELECT count(*) FROM productos)::int AS productos, (SELECT count(*) FROM usuarios)::int AS usuarios'
    );
    expect(rows[0]).toEqual({ productos: 20, usuarios: 4 });
  });

  test('acepta parámetros de tipo arreglo (los usan los loaders)', async () => {
    const { rows } = await db.query<{ id: number }>(
      'SELECT id FROM productos WHERE id = ANY($1::int[]) ORDER BY id',
      [[1, 2, 3]]
    );
    expect(rows.map((r) => r.id)).toEqual([1, 2, 3]);
  });
});
