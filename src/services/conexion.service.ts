import { execFile } from 'child_process';

import { ErrorDeNegocio } from './errores';

export const HOSTS_PERMITIDOS: readonly string[] = ['proveedor.origen.com', 'db', '127.0.0.1'];

export const red = {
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
