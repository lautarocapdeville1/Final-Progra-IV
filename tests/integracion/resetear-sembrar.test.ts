/**
 * TPFINAL-34 · Mutaciones resetear y sembrar, sólo con NODE_ENV=test.
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { crearServidor } from '../../src/graphql/servidor';
import { resolversDeTest } from '../../src/graphql/resolvers/test';
import { codigo, contextoAnonimo, ejecutar } from '../helpers/graphql';

const RESETEAR = 'mutation Resetear { resetear }';
const SEMBRAR = 'mutation Sembrar { sembrar }';

async function contar(): Promise<Record<string, number>> {
  const { rows } = await db.query<Record<string, number>>(
    `SELECT (SELECT count(*) FROM usuarios)::int AS usuarios,
            (SELECT count(*) FROM productos WHERE activo)::int AS productos,
            (SELECT count(*) FROM mesas)::int AS mesas,
            (SELECT count(*) FROM pedidos)::int AS pedidos,
            (SELECT count(*) FROM comentarios)::int AS resenas`
  );
  return rows[0];
}

describe('TPFINAL-34 · resetear y sembrar', () => {
  const servidorTest = crearServidor('test');

  beforeAll(async () => {
    const res = await ejecutar(servidorTest, SEMBRAR);
    expect(res.errors).toBeUndefined();
  });

  test('sembrar carga los usuarios, el catálogo y las mesas iniciales', async () => {
    expect(await contar()).toEqual({ usuarios: 4, productos: 20, mesas: 10, pedidos: 0, resenas: 0 });
  });

  test('resetear + sembrar vuelve siempre a los mismos datos, con los mismos ids de producto', async () => {
    const { rows: antes } = await db.query<{ id: number; nombre: string }>('SELECT id, nombre FROM productos ORDER BY id');

    // Datos que deja un test: pedido, reseña, usuario y producto nuevos, y un producto desactivado.
    await db.query("INSERT INTO pedidos (mesa_id, estado, total) VALUES (4, 'abierto', 100)");
    await db.query("INSERT INTO comentarios (autor, texto, calificacion) VALUES ('x', 'y', 5)");
    await db.query("INSERT INTO usuarios (username, password, rol) VALUES ('intruso', 'x', 'admin')");
    await db.query("INSERT INTO productos (nombre, tipo) VALUES ('Producto de un test', 'pasteleria')");
    await db.query('UPDATE productos SET activo = false, precio_base = 1 WHERE id = 5');

    expect((await ejecutar(servidorTest, RESETEAR)).data).toEqual({ resetear: true });
    expect((await ejecutar(servidorTest, SEMBRAR)).data).toEqual({ sembrar: true });

    expect(await contar()).toEqual({ usuarios: 4, productos: 20, mesas: 10, pedidos: 0, resenas: 0 });
    const { rows: despues } = await db.query<{ id: number; nombre: string }>('SELECT id, nombre FROM productos ORDER BY id');
    expect(despues).toEqual(antes);
    const { rows: expreso } = await db.query<{ precio_base: string }>('SELECT precio_base FROM productos WHERE id = 5');
    expect(Number(expreso[0].precio_base)).toBe(2500);
  });

  test('las mesas iniciales tienen id igual a su número (1 a 10)', async () => {
    const { rows } = await db.query<{ id: number; numero: number }>('SELECT id, numero FROM mesas ORDER BY id');
    expect(rows.every((m) => m.id === m.numero)).toBe(true);
  });

  test('en producción resetear y sembrar no existen en el esquema', async () => {
    const servidorProduccion = crearServidor('production');

    const res = await ejecutar(servidorProduccion, RESETEAR, {}, contextoAnonimo());

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(await contar()).toMatchObject({ usuarios: 4 });
  });

  test('el resolver se niega a correr fuera de NODE_ENV=test aunque lo llamen directo', async () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const resetear = resolversDeTest.Mutation?.resetear;
      if (typeof resetear !== 'function') throw new Error('falta el resolver resetear');
      await expect(resetear({}, {}, contextoAnonimo(), {} as never)).rejects.toMatchObject({
        extensions: { code: 'FORBIDDEN' },
      });
    } finally {
      process.env.NODE_ENV = original;
    }
  });
});
