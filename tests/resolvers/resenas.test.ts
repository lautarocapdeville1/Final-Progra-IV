/**
 * F7 · Reseñas (openspec/changes/f7-resenas).
 */
import { beforeAll, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import type { Contexto } from '../../src/graphql/contexto';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { codigo, contextoAnonimo, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

const cliente: Contexto = {
  ...contextoAnonimo(),
  usuario: { id: 4, username: 'cliente', rol: 'cliente' as const, nombre: 'Cliente' },
};

const RESENAS = 'query Resenas { resenas { id autor texto puntaje creadaEn } }';
const CREAR = `mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje creadaEn }
}`;

interface ResenaResp {
  id: string;
  autor: string;
  texto: string;
  puntaje: number;
  creadaEn: string;
}

function crear(texto: string, puntaje: number, contexto: Contexto = cliente) {
  return ejecutar<{ crearResena: ResenaResp }>(servidor, CREAR, { texto, puntaje }, contexto);
}

async function listar(): Promise<ResenaResp[]> {
  const res = await ejecutar<{ resenas: ResenaResp[] }>(servidor, RESENAS, {}, contextoAnonimo());
  expect(res.errors).toBeUndefined();
  return res.data?.resenas ?? [];
}

async function cantidad(): Promise<number> {
  const { rows } = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM comentarios');
  return rows[0].n;
}

beforeAll(async () => {
  await inicializarBase();
});

describe('F7 · reseñas', () => {
  test('CA-1: cualquiera lee las reseñas, la más nueva primero', async () => {
    await db.query("INSERT INTO comentarios (autor, texto, calificacion) VALUES ('Ana', 'Primera', 4), ('Beto', 'Segunda', 5)");

    const lista = await listar();

    expect(lista.slice(0, 2).map((r) => r.texto)).toEqual(['Segunda', 'Primera']);
    expect(new Date(lista[0].creadaEn).toISOString()).toBe(lista[0].creadaEn);
  });

  test('CA-2: un cliente logueado publica y el autor es su nombre', async () => {
    const res = await crear('Muy buen café', 5);

    expect(res.errors).toBeUndefined();
    expect(res.data?.crearResena).toMatchObject({ autor: 'Cliente', texto: 'Muy buen café', puntaje: 5 });
    expect((await listar())[0].id).toBe(res.data?.crearResena.id);
  });

  test('CA-3: sin sesión no se publica', async () => {
    const antes = await cantidad();

    const res = await crear('Anónima', 3, contextoAnonimo());

    expect(codigo(res)).toBe('UNAUTHENTICATED');
    expect(await cantidad()).toBe(antes);
  });

  test.each(['', '   ', 'x'.repeat(501)])('CA-4: rechaza un texto inválido (largo %#)', async (texto) => {
    const res = await crear(texto, 4);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('La reseña debe tener entre 1 y 500 caracteres.');
  });

  test('CA-4: acepta un texto de exactamente 500 caracteres', async () => {
    const res = await crear('x'.repeat(500), 4);

    expect(res.errors).toBeUndefined();
    expect(res.data?.crearResena.texto).toHaveLength(500);
  });

  test.each([0, 6])('CA-5: rechaza el puntaje %i', async (puntaje) => {
    const res = await crear('Texto', puntaje);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('El puntaje debe estar entre 1 y 5.');
  });

  test.each([1, 5])('CA-5: acepta el puntaje %i', async (puntaje) => {
    expect((await crear('Texto', puntaje)).errors).toBeUndefined();
  });

  test('CA-6: el texto se guarda y se devuelve tal cual', async () => {
    const texto = '<img src=x onerror=alert(1)> ¡rico!';

    await crear(texto, 2);

    expect((await listar())[0].texto).toBe(texto);
  });

  test('CA-7: el cliente no puede elegir el autor', async () => {
    const antes = await cantidad();

    const res = await ejecutar(
      servidor,
      'mutation { crearResena(texto: "Hola", puntaje: 5, autor: "Valentina") { id } }',
      {},
      cliente
    );

    expect(codigo(res)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(await cantidad()).toBe(antes);
  });
});
