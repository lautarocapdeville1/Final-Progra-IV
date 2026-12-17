import fs from 'fs';
import path from 'path';

import config from '../config';

/**
 * Carga el esquema SDL.
 *
 * `schema.graphql` es el esquema de producción. `schema.test.graphql` agrega
 * las mutaciones que sólo existen con NODE_ENV=test (resetear y sembrar, para
 * que los E2E arranquen siempre con los mismos datos).
 */
export const ARCHIVO_ESQUEMA = path.join(__dirname, 'schema.graphql');
export const ARCHIVO_ESQUEMA_TEST = path.join(__dirname, 'schema.test.graphql');

export function typeDefs(entorno: string = config.nodeEnv): string[] {
  const definiciones = [fs.readFileSync(ARCHIVO_ESQUEMA, 'utf8')];
  if (entorno === 'test' && fs.existsSync(ARCHIVO_ESQUEMA_TEST)) {
    definiciones.push(fs.readFileSync(ARCHIVO_ESQUEMA_TEST, 'utf8'));
  }
  return definiciones;
}
