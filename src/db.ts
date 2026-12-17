import fs from 'fs';
import path from 'path';
import { Pool, type QueryResultRow } from 'pg';
import type { PGlite } from '@electric-sql/pglite';

import config from './config';

/**
 * Acceso a la base de datos.
 *
 * Hay dos motores con la misma interfaz (`query`):
 *  - `pg`: PostgreSQL real (Docker). Es el que usa la aplicación.
 *  - `pglite`: PostgreSQL compilado a WebAssembly, en memoria y dentro del
 *    mismo proceso. Lo usa `npm test` (DB_DRIVER=pglite) para correr sin
 *    Docker: cada archivo de test arranca con su propia base vacía.
 *
 * Las consultas son SIEMPRE parametrizadas: el texto SQL va por un lado y
 * los valores por otro ($1, $2, ...).
 */

export type Motor = 'pg' | 'pglite';

/** Lo que devuelve una consulta (lo mismo con los dos motores). */
export interface ResultadoConsulta<T> {
  rows: T[];
  rowCount: number;
}

export function motor(): Motor {
  return process.env.DB_DRIVER === 'pglite' ? 'pglite' : 'pg';
}

export const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('[db] error inesperado en el pool:', err.message);
});

/** Esquema que se aplica a la base en memoria (el mismo que usa Docker). */
const ARCHIVO_ESQUEMA = path.join(__dirname, '..', 'docker', 'initdb', '01-esquema.sql');

let pglite: Promise<PGlite> | null = null;

function basePglite(): Promise<PGlite> {
  if (!pglite) {
    pglite = (async () => {
      const { PGlite: Motor } = await import('@electric-sql/pglite');
      const base = new Motor();
      // PGlite ejecuta SQL de varias sentencias con su método `exec` (no tiene
      // nada que ver con child_process: no hay shell ni comandos del sistema).
      const ejecutarSql = base.exec.bind(base);
      await ejecutarSql(fs.readFileSync(ARCHIVO_ESQUEMA, 'utf8'));
      return base;
    })();
  }
  return pglite;
}

/** Cantidad de consultas ejecutadas (la usa el test que demuestra que no hay N+1). */
let consultasEjecutadas = 0;

export function cantidadDeConsultas(): number {
  return consultasEjecutadas;
}

/**
 * Ejecuta una consulta parametrizada.
 * @param text   Consulta SQL con marcadores $1, $2, ...
 * @param params Valores de los parámetros
 *
 * El tipo `T` describe la forma de cada fila: `db.query<Producto>(...)`.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<ResultadoConsulta<T>> {
  consultasEjecutadas += 1;

  if (motor() === 'pglite') {
    const base = await basePglite();
    const resultado = await base.query<T>(text, params);
    return { rows: resultado.rows, rowCount: resultado.affectedRows ?? resultado.rows.length };
  }

  const resultado = await pool.query<T>(text, params);
  return { rows: resultado.rows, rowCount: resultado.rowCount ?? 0 };
}

/** Cierra las conexiones (al terminar los tests). */
export async function cerrar(): Promise<void> {
  if (pglite) {
    const base = await pglite;
    await base.close();
    pglite = null;
  }
  await pool.end();
}
