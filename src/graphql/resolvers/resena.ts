import * as comentarios from '../../services/comentarios.service';
import { exigirSesion } from '../autorizacion';
import { deNegocio } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { paginar } from '../paginacion';
import { esquemaResena, validar } from '../validacion';

export const resolversResena: Resolvers = {
  Query: {
    resenas: async (_padre, { limite, desplazamiento }) =>
      paginar(await comentarios.listar(), { limite, desplazamiento }),
  },

  Mutation: {
    crearResena: (_padre, argumentos, contexto) => {
      const usuario = exigirSesion(contexto);
      const { texto, puntaje } = validar(esquemaResena, argumentos);

      return deNegocio(() =>
        comentarios.crear({ autor: usuario.nombre ?? usuario.username, texto, calificacion: puntaje })
      );
    },
  },

  Resena: {
    autor: (resena) => resena.autor ?? 'Anónimo',
    texto: (resena) => resena.texto ?? '',
    puntaje: (resena) => resena.calificacion ?? 0,
    creadaEn: (resena) => new Date(resena.creado_en).toISOString(),
  },
};