import type { Request, Response } from 'express';

import {
  crearSesion,
  destruirSesion,
  limpiarCookieSesion,
  obtenerSesion,
} from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';
import { crearLoaders, type Loaders } from './loaders';

export interface ManejoSesion {
  iniciar(usuario: UsuarioSesion): void;
  cerrar(): void;
}

export interface Contexto {
  usuario: UsuarioSesion | null;
  ip: string;
  sesion: ManejoSesion;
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
