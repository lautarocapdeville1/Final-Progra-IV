import type { Resolvers } from '../generated/tipos';
import { resolversPedido } from './pedido';
import { resolversProducto } from './producto';
import { resolversDeTest } from './test';

/**
 * Resolvers de la API. Cada tipo del esquema tiene su archivo en esta carpeta
 * y acá se combinan.
 */
const resolversDeProduccion: Resolvers[] = [resolversProducto, resolversPedido];

/** Resolvers para el entorno: en test se suman resetear y sembrar. */
export function resolversPara(entorno: string): Resolvers[] {
  return entorno === 'test' ? [...resolversDeProduccion, resolversDeTest] : resolversDeProduccion;
}
