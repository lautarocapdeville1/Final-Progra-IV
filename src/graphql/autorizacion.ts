import type { Rol, UsuarioSesion } from '../tipos';
import type { Contexto } from './contexto';
import { noAutenticado, prohibido } from './errores';

export const PERSONAL: Rol[] = ['barista', 'mozo', 'admin'];

export function exigirSesion(contexto: Contexto): UsuarioSesion {
  if (!contexto.usuario) throw noAutenticado();
  return contexto.usuario;
}

export function exigirRol(contexto: Contexto, roles: readonly Rol[]): UsuarioSesion {
  const usuario = exigirSesion(contexto);
  if (!roles.includes(usuario.rol)) throw prohibido();
  return usuario;
}
