import type { Rol, UsuarioSesion } from '../tipos';
import type { Contexto } from './contexto';
import { noAutenticado, prohibido } from './errores';

/**
 * Autorización en los resolvers.
 *
 * Se llama en CADA resolver protegido, también en los campos sensibles a los
 * que se llega por una relación (por ejemplo Mesa.pedidos): controlar sólo la
 * query raíz no alcanza en GraphQL (falla 30).
 */

/** Roles del personal de la cafetería. */
export const PERSONAL: Rol[] = ['barista', 'mozo', 'admin'];

/** Exige una sesión. Devuelve el usuario o lanza UNAUTHENTICATED. */
export function exigirSesion(contexto: Contexto): UsuarioSesion {
  if (!contexto.usuario) throw noAutenticado();
  return contexto.usuario;
}

/** Exige una sesión con alguno de los roles. Lanza UNAUTHENTICATED o FORBIDDEN. */
export function exigirRol(contexto: Contexto, roles: readonly Rol[]): UsuarioSesion {
  const usuario = exigirSesion(contexto);
  if (!roles.includes(usuario.rol)) throw prohibido();
  return usuario;
}
