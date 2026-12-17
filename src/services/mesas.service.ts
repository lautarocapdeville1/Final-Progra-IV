import * as db from '../db';
import type { Mesa } from '../tipos';

/** Servicio de mesas del salón. */

/** Devuelve la mesa con ese id, o null. */
export async function obtener(id: number): Promise<Mesa | null> {
  const { rows } = await db.query<Mesa>('SELECT id, numero FROM mesas WHERE id = $1', [id]);
  return rows[0] ?? null;
}
