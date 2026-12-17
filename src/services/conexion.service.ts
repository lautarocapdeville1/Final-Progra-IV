import { execFile } from 'child_process';

import { ErrorDeNegocio } from './errores';

/**
 * Prueba de conexión con el proveedor (F9, falla 20 del TP4).
 *
 * - El host se valida contra una LISTA BLANCA antes de hacer nada.
 * - El ping se ejecuta con execFile: sin shell y con el host como UN solo
 *   argumento, así que ; | && $() no se interpretan.
 */

/** Lista blanca: los únicos hosts contra los que se puede probar la conexión. */
export const HOSTS_PERMITIDOS: readonly string[] = ['proveedor.origen.com', 'db', '127.0.0.1'];

/** Operaciones de red (un objeto, para poder reemplazarlas en los tests). */
export const red = {
  /** Hace un ping y devuelve si el host respondió. */
  ping(host: string): Promise<boolean> {
    return new Promise((resolver) => {
      execFile('ping', ['-c', '1', '-W', '2', host], { timeout: 5000 }, (error) => resolver(!error));
    });
  },
};

export async function probar(host: string): Promise<boolean> {
  if (!HOSTS_PERMITIDOS.includes(host)) {
    throw new ErrorDeNegocio('entrada', 'Host no permitido.');
  }
  return red.ping(host);
}
