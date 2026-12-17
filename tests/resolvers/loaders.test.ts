/**
 * F10 · Loaders por petición (CA-4) y orden de los resultados por lote.
 */
import type { Request, Response } from 'express';
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { crearContexto } from '../../src/graphql/contexto';
import { crearLoaders } from '../../src/graphql/loaders';
import { inicializarBase } from '../../src/inicializar';

const peticion = { headers: {}, ip: '10.0.0.1' } as unknown as Request;
const respuesta = {} as unknown as Response;

beforeAll(async () => {
  await inicializarBase();
});

describe('F10 · loaders', () => {
  test('CA-4: cada contexto crea sus propios loaders', async () => {
    const uno = await crearContexto({ req: peticion, res: respuesta });
    const otro = await crearContexto({ req: peticion, res: respuesta });

    expect(uno.loaders).toBeDefined();
    expect(uno.loaders).not.toBe(otro.loaders);
    expect(uno.loaders.producto).not.toBe(otro.loaders.producto);
  });

  test('el loader de productos agrupa en una consulta y respeta el orden de las claves', async () => {
    const loaders = crearLoaders();
    const antes = db.cantidadDeConsultas();

    const productos = await Promise.all([19, 9999, 5].map((id) => loaders.producto.load(id)));

    expect(productos.map((p) => p?.nombre ?? null)).toEqual(['Muffin de chocolate', null, 'Espresso Mediano Colombia']);
    expect(db.cantidadDeConsultas() - antes).toBe(1);
  });

  test('el loader de mesas devuelve null para una mesa inexistente', async () => {
    const loaders = crearLoaders();

    const mesas = await loaders.mesa.loadMany([3, 99, 1]);

    expect(mesas).toEqual([{ id: 3, numero: 3 }, null, { id: 1, numero: 1 }]);
  });
});
