import type { UsuarioSesion } from '../tipos';

/**
 * Contexto de cada operación GraphQL: lo reciben todos los resolvers.
 * Se arma en cada petición a partir de la sesión (cookie) del TP4.
 */
export interface Contexto {
  /** Usuario de la sesión, o null si la petición es anónima. */
  usuario: UsuarioSesion | null;
}
