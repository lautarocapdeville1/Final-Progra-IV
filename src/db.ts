import fs from 'fs';
import path from 'path';
import { Pool, type QueryResultRow } from 'pg';
import type { PGlite } from '@electric-sql/pglite';

import config from './config';

export type Motor = 'pg' | 'pglite';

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

const ARCHIVO_ESQUEMA = path.join(__dirname, '..', 'docker', 'initdb', '01-esquema.sql');

let pglite: Promise<PGlite> | null = null;

function basePglite(): Promise<PGlite> {
  if (!pglite) {
    pglite = (async () => {
      const { PGlite: Motor } = await import('@electric-sql/pglite');
      const base = new Motor();
      const ejecutarSql = base.exec.bind(base);
      await ejecutarSql(fs.readFileSync(ARCHIVO_ESQUEMA, 'utf8'));
      return base;
    })();
  }
  return pglite;
}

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

export async function cerrar(): Promise<void> {
  if (pglite) {
    const base = await pglite;
    await base.close();
    pglite = null;
  }
  await pool.end();
}
