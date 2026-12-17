import * as comentarios from '../../services/comentarios.service';
import { exigirSesion } from '../autorizacion';
import { deNegocio } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaResena, validar } from '../validacion';

/**
 * F7 · Reseñas.
 *
 * El texto se guarda TAL CUAL: no se sanitiza ni se recorta. El escape es
 * responsabilidad de quien lo muestra (el front usa textContent).
 */
export const resolversResena: Resolvers = {
  Query: {
    resenas: () => comentarios.listar(),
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
    // Filas viejas del TP4 pueden tener autor o texto nulos.
    autor: (resena) => resena.autor ?? 'Anónimo',
    texto: (resena) => resena.texto ?? '',
    puntaje: (resena) => resena.calificacion ?? 0,
    creadaEn: (resena) => new Date(resena.creado_en).toISOString(),
  },
};
