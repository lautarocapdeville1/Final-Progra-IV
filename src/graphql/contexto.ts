import type { Request, Response } from 'express';

import {
  crearSesion,
  destruirSesion,
  limpiarCookieSesion,
  obtenerSesion,
} from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';
import { crearLoaders, type Loaders } from './loaders';

/**
 * Contexto de cada operación GraphQL: lo reciben todos los resolvers.
 * Se arma en cada petición a partir de la sesión con cookie del TP4.
 */

/** Iniciar y cerrar la sesión sin que los resolvers toquen req/res. */
export interface ManejoSesion {
  iniciar(usuario: UsuarioSesion): void;
  cerrar(): void;
}

export interface Contexto {
  /** Usuario de la sesión, o null si la petición es anónima. */
  usuario: UsuarioSesion | null;
  /** IP de la petición (la usa el límite de intentos de login). */
  ip: string;
  sesion: ManejoSesion;
  /** Loaders de DataLoader de ESTA petición (F10). */
  loaders: Loaders;
}

export async function crearContexto({ req, res }: { req: Request; res: Response }): Promise<Contexto> {
  const sesion = obtenerSesion(req);

  return {
    usuario: sesion ? sesion.usuario : null,
    ip: req.ip ?? 'desconocida',
    loaders: crearLoaders(),
    sesion: {
      iniciar: (usuario) => {
        crearSesion(req, res, usuario);
      },
      cerrar: () => {
        destruirSesion(req);
        limpiarCookieSesion(res);
      },
    },
  };
}
