import type { Resolvers } from '../generated/tipos';
import { resolversAdmin } from './admin';
import { resolversMesa } from './mesa';
import { resolversPedido } from './pedido';
import { resolversProducto } from './producto';
import { resolversResena } from './resena';
import { resolversDeTest } from './test';
import { resolversUsuario } from './usuario';

/**
 * Resolvers de la API. Cada tipo del esquema tiene su archivo en esta carpeta
 * y acá se combinan.
 */
const resolversDeProduccion: Resolvers[] = [resolversProducto, resolversPedido, resolversMesa, resolversResena, resolversUsuario, resolversAdmin];

/** Resolvers para el entorno: en test se suman resetear y sembrar. */
export function resolversPara(entorno: string): Resolvers[] {
  return entorno === 'test' ? [...resolversDeProduccion, resolversDeTest] : resolversDeProduccion;
}
