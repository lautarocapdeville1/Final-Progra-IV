/**
 * F9 · Administración (openspec/changes/f9-administracion).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import * as db from '../../src/db';
import type { Contexto } from '../../src/graphql/contexto';
import { crearServidor } from '../../src/graphql/servidor';
import { inicializarBase } from '../../src/inicializar';
import { red } from '../../src/services/conexion.service';
import { codigo, contextoAnonimo, contextoCon, ejecutar } from '../helpers/graphql';

const servidor = crearServidor();

let idValentina = 0;
let idCliente = 0;
let admin: Contexto;

const USUARIOS = 'query Usuarios { usuarios { id usuario rol } }';
const CAMBIAR_ROL = `mutation CambiarRol($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { usuario rol } }`;
const REPORTE = `query Reporte($desde: String, $hasta: String) {
  reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado }
}`;
const PROBAR = 'mutation ProbarConexion($host: String!) { probarConexion(host: $host) }';

async function idDe(username: string): Promise<number> {
  const { rows } = await db.query<{ id: number }>('SELECT id FROM usuarios WHERE username = $1', [username]);
  return rows[0].id;
}

async function rolDe(id: number): Promise<string> {
  const { rows } = await db.query<{ rol: string }>('SELECT rol FROM usuarios WHERE id = $1', [id]);
  return rows[0].rol;
}

/** Crea un pedido directo en la base con la fecha indicada. */
async function pedido(items: [number, number][], opciones: { fecha?: string; estado?: string } = {}): Promise<void> {
  const { rows } = await db.query<{ id: number }>(
    "INSERT INTO pedidos (estado, total, creado_en) VALUES ($1, 0, COALESCE($2::timestamptz, now())) RETURNING id",
    [opciones.estado ?? 'abierto', opciones.fecha ?? null]
  );
  for (const [productoId, cantidad] of items) {
    await db.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
       SELECT $1, id, $3, gramos_x_precio FROM (
         SELECT id, COALESCE(gramos, 0) * precio_por_gramo + precio_base AS gramos_x_precio FROM productos WHERE id = $2
       ) p`,
      [rows[0].id, productoId, cantidad]
    );
  }
}

beforeAll(async () => {
  await inicializarBase();
  idValentina = await idDe('valentina');
  idCliente = await idDe('cliente');
  admin = { ...contextoAnonimo(), usuario: { id: idValentina, username: 'valentina', rol: 'admin', nombre: 'Valentina' } };
});

beforeEach(async () => {
  await db.query('DELETE FROM pedido_items');
  await db.query('DELETE FROM pedidos');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('F9 · sólo ADMIN', () => {
  test('CA-1: cada operación rechaza a quien no es admin', async () => {
    const ping = vi.spyOn(red, 'ping').mockResolvedValue(true);
    const operaciones: [string, Record<string, unknown>][] = [
      [USUARIOS, {}],
      [CAMBIAR_ROL, { usuarioId: String(idCliente), rol: 'ADMIN' }],
      [REPORTE, {}],
      [PROBAR, { host: '127.0.0.1' }],
    ];
    const casos: [Contexto, string][] = [
      [contextoAnonimo(), 'UNAUTHENTICATED'],
      [contextoCon('cliente'), 'FORBIDDEN'],
      [contextoCon('mozo'), 'FORBIDDEN'],
      [contextoCon('barista'), 'FORBIDDEN'],
    ];

    for (const [query, variables] of operaciones) {
      for (const [contexto, esperado] of casos) {
        expect(codigo(await ejecutar(servidor, query, variables, contexto)), `${contexto.usuario?.rol ?? 'anónimo'}`).toBe(esperado);
      }
    }
    expect(await rolDe(idCliente)).toBe('cliente');
    expect(ping).not.toHaveBeenCalled();
  });

  test('CA-2: el admin lista los usuarios sin contraseñas', async () => {
    const res = await ejecutar<{ usuarios: { usuario: string; rol: string }[] }>(servidor, USUARIOS, {}, admin);

    expect(res.errors).toBeUndefined();
    expect(res.data?.usuarios.map((u) => [u.usuario, u.rol])).toEqual([
      ['valentina', 'ADMIN'],
      ['barista', 'BARISTA'],
      ['mozo', 'MOZO'],
      ['cliente', 'CLIENTE'],
    ]);
    expect(JSON.stringify(res)).not.toMatch(/\$2[aby]\$|password|contrasena/);
  });
});

describe('F9 · cambiar el rol', () => {
  test('CA-3: el admin cambia el rol de otro usuario', async () => {
    const res = await ejecutar(servidor, CAMBIAR_ROL, { usuarioId: String(idCliente), rol: 'MOZO' }, admin);

    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ cambiarRol: { usuario: 'cliente', rol: 'MOZO' } });
    expect(await rolDe(idCliente)).toBe('mozo');
    await db.query("UPDATE usuarios SET rol = 'cliente' WHERE id = $1", [idCliente]);
  });

  test('CA-4: nadie se cambia su propio rol', async () => {
    const res = await ejecutar(servidor, CAMBIAR_ROL, { usuarioId: String(idValentina), rol: 'CLIENTE' }, admin);

    expect(codigo(res)).toBe('FORBIDDEN');
    expect(res.errors?.[0].message).toBe('No podés cambiar tu propio rol.');
    expect(await rolDe(idValentina)).toBe('admin');
  });

  test.each(['999999', 'abc'])('CA-5: un usuario inexistente (%s) da NOT_FOUND', async (usuarioId) => {
    const res = await ejecutar(servidor, CAMBIAR_ROL, { usuarioId, rol: 'ADMIN' }, admin);

    expect(codigo(res)).toBe('NOT_FOUND');
    expect(res.errors?.[0].message).toBe('El usuario no existe.');
  });
});

describe('F9 · reporte por origen', () => {
  function reporte(variables: Record<string, unknown> = {}) {
    return ejecutar<{ reportePorOrigen: { origen: string; unidades: number; facturado: number }[] }>(
      servidor,
      REPORTE,
      variables,
      admin
    );
  }

  test('CA-6: agrupa por origen sin cancelados ni pastelería', async () => {
    await pedido([[5, 2], [19, 1]]);
    await pedido([[10, 1]]);
    await pedido([[7, 3]], { estado: 'cancelado' });

    const res = await reporte();

    expect(res.errors).toBeUndefined();
    expect(res.data?.reportePorOrigen).toEqual([
      { origen: 'Brasil', unidades: 1, facturado: 4040 },
      { origen: 'Colombia', unidades: 2, facturado: 14720 },
    ]);
  });

  test('CA-7: filtra entre fechas inclusive', async () => {
    await pedido([[5, 1]], { fecha: '2026-11-10T15:00:00Z' });
    await pedido([[10, 2]], { fecha: '2026-12-05T15:00:00Z' });
    await pedido([[13, 1]], { fecha: '2026-12-31T20:00:00Z' });

    const res = await reporte({ desde: '2026-12-01', hasta: '2026-12-31' });

    expect(res.data?.reportePorOrigen).toEqual([
      { origen: 'Brasil', unidades: 2, facturado: 8080 },
      { origen: 'Colombia', unidades: 1, facturado: 4280 },
    ]);
  });

  test.each([
    [{ desde: '01/12/2026' }, 'Las fechas tienen que tener el formato AAAA-MM-DD.'],
    [{ hasta: '2026-02-30' }, 'Las fechas tienen que tener el formato AAAA-MM-DD.'],
    [{ desde: '2026-12-31', hasta: '2026-12-01' }, 'La fecha desde no puede ser posterior a hasta.'],
  ])('CA-8: rechaza fechas inválidas (%j)', async (variables, mensaje) => {
    const res = await reporte(variables);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe(mensaje);
  });
});

describe('F9 · probar la conexión', () => {
  test.each([true, false])('CA-9: con un host permitido devuelve el resultado del ping (%s)', async (respondio) => {
    const ping = vi.spyOn(red, 'ping').mockResolvedValue(respondio);

    const res = await ejecutar(servidor, PROBAR, { host: '127.0.0.1' }, admin);

    expect(res.data).toEqual({ probarConexion: respondio });
    expect(ping).toHaveBeenCalledWith('127.0.0.1');
  });

  test.each(['google.com', '127.0.0.1; cat /etc/passwd', '$(id)'])('CA-10: rechaza el host %s sin hacer ping', async (host) => {
    const ping = vi.spyOn(red, 'ping').mockResolvedValue(true);

    const res = await ejecutar(servidor, PROBAR, { host }, admin);

    expect(codigo(res)).toBe('BAD_USER_INPUT');
    expect(res.errors?.[0].message).toBe('Host no permitido.');
    expect(ping).not.toHaveBeenCalled();
  });
});
