import type { Resolvers } from '../generated/tipos';
import { resolversAdmin } from './admin';
import { resolversMesa } from './mesa';
import { resolversPedido } from './pedido';
import { resolversProducto } from './producto';
import { resolversResena } from './resena';
import { resolversDeTest } from './test';
import { resolversUsuario } from './usuario';

const resolversDeProduccion: Resolvers[] = [resolversProducto, resolversPedido, resolversMesa, resolversResena, resolversUsuario, resolversAdmin];

export function resolversPara(entorno: string): Resolvers[] {
  return entorno === 'test' ? [...resolversDeProduccion, resolversDeTest] : resolversDeProduccion;
}
