/**
 * F2 · Catálogo con filtros y F3 · Precio del dominio
 * (openspec/changes/f2-f3-catalogo-precio).
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { CATALOGO, calcularPrecio } from '../../src/catalogo';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, ejecutar } from '../helpers/graphql';

interface ProductoResp {
  id: string;
  nombre: string;
  tipo: string;
  tamanio: string | null;
  gramosCafe: number | null;
  variedad: { nombre: string; descripcion: string } | null;
  precio: number;
}

const PRODUCTOS = `
  query Productos($filtro: FiltroProductos) {
    productos(filtro: $filtro) { id nombre tipo tamanio gramosCafe variedad { nombre descripcion } precio }
  }`;

const PRODUCTO = `
  query Producto($id: ID!) {
    producto(id: $id) { id nombre tipo tamanio gramosCafe variedad { nombre descripcion } precio }
  }`;

const servidor = crearServidor();

async function productos(filtro?: Record<string, unknown>) {
  return ejecutar<{ productos: ProductoResp[] }>(servidor, PRODUCTOS, { filtro });
}

async function nombres(filtro?: Record<string, unknown>): Promise<string[]> {
  const res = await productos(filtro);
  expect(res.errors).toBeUndefined();
  return (res.data?.productos ?? []).map((p) => p.nombre).sort();
}

beforeAll(async () => {
  await inicializarBase();
});

describe('F2 · catálogo con filtros', () => {
  test('CA-1: sin filtro devuelve los 20 productos con nombre y tipo', async () => {
    const res = await productos();

    expect(res.errors).toBeUndefined();
    expect(res.data?.productos).toHaveLength(20);
    expect(new Set(res.data?.productos.map((p) => p.tipo))).toEqual(new Set(['EXPRESO', 'FILTRADO', 'PASTELERIA']));
  });

  test('CA-2: filtra por tipo', async () => {
    expect(await nombres({ tipo: 'PASTELERIA' })).toEqual(['Muffin de chocolate', 'Porción de torta selva negra']);
  });

  test('CA-3: filtra por origen y trae la variedad con sus notas', async () => {
    const res = await productos({ origen: 'Colombia' });
    const lista = res.data?.productos ?? [];

    expect(lista).toHaveLength(6);
    for (const p of lista) {
      expect(p.variedad?.nombre).toBe('Colombia');
      expect(p.variedad?.descripcion).toMatch(/cítricas y florales/);
    }
  });

  test('CA-4: filtra por texto sin distinguir mayúsculas', async () => {
    expect(await nombres({ texto: 'SELVA' })).toEqual(['Porción de torta selva negra']);
  });

  test('CA-5: filtra por precio máximo', async () => {
    expect(await nombres({ precioMax: 4100 })).toEqual(['Filtrado Pocillo Brasil', 'Muffin de chocolate']);
  });

  test('CA-6: combina los filtros', async () => {
    expect(await nombres({ tipo: 'FILTRADO', origen: 'Etiopía', precioMax: 6000 })).toEqual(['Filtrado Pocillo Etiopía']);
  });

  test('CA-7: un texto con SQL no altera la consulta', async () => {
    expect(await nombres({ texto: "' OR 1=1 --" })).toEqual([]);
  });

  test.each([
    [{ texto: 'x'.repeat(101) }, 'El texto de búsqueda no puede superar los 100 caracteres.'],
    [{ origen: 'x'.repeat(51) }, 'El origen no puede superar los 50 caracteres.'],
    [{ precioMax: -1 }, 'El precio máximo no puede ser negativo.'],
  ])('CA-8: rechaza filtros inválidos con BAD_USER_INPUT (%#)', async (filtro, mensaje) => {
    const res = await productos(filtro);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe(mensaje);
  });

  test('CA-9: un producto dado de baja no aparece', async () => {
    const { rows } = await db.query<{ id: number }>(
      "INSERT INTO productos (nombre, tipo, precio_base, activo) VALUES ('Alfajor de baja', 'pasteleria', 900, false) RETURNING id"
    );

    expect(await nombres({ texto: 'Alfajor' })).toEqual([]);
    const res = await ejecutar(servidor, PRODUCTO, { id: String(rows[0].id) });
    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ producto: null });
  });
});

describe('F2 · producto por id', () => {
  test('CA-10: devuelve el producto con sus datos de café', async () => {
    const res = await ejecutar<{ producto: ProductoResp }>(servidor, PRODUCTO, { id: '5' });

    expect(res.errors).toBeUndefined();
    expect(res.data?.producto).toMatchObject({
      id: '5',
      nombre: 'Espresso Mediano Colombia',
      tipo: 'EXPRESO',
      tamanio: 'Mediano',
      gramosCafe: 27,
      variedad: { nombre: 'Colombia' },
    });
  });

  test.each(['9999', 'abc', '-1', '1.5'])('CA-11: un id inexistente o inválido (%s) devuelve null sin errores', async (id) => {
    const res = await ejecutar(servidor, PRODUCTO, { id });

    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ producto: null });
  });

  test('CA-12: la pastelería no tiene datos de café', async () => {
    const res = await productos({ texto: 'Muffin' });

    expect(res.data?.productos[0]).toMatchObject({ tipo: 'PASTELERIA', tamanio: null, gramosCafe: null, variedad: null });
  });
});

describe('F3 · precio del dominio', () => {
  test('CA-13: el expreso mediano de Colombia vale $7.360', async () => {
    const res = await ejecutar<{ producto: ProductoResp }>(servidor, PRODUCTO, { id: '5' });

    expect(res.data?.producto.precio).toBe(7360);
  });

  test('CA-15: cada precio coincide con calcularPrecio() del catálogo', async () => {
    const res = await productos();
    const porNombre = new Map(CATALOGO.map((p) => [p.nombre, calcularPrecio(p)]));

    for (const p of res.data?.productos ?? []) {
      expect(p.precio, p.nombre).toBe(porNombre.get(p.nombre));
    }
  });

  test('CA-14: el precio sigue a los datos de la base', async () => {
    await db.query("UPDATE productos SET precio_base = 3000 WHERE nombre = 'Muffin de chocolate'");
    try {
      const res = await productos({ texto: 'Muffin' });
      expect(res.data?.productos[0].precio).toBe(3000);
    } finally {
      await db.query("UPDATE productos SET precio_base = 2500 WHERE nombre = 'Muffin de chocolate'");
    }
  });
});
