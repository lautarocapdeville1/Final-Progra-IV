import * as conexion from '../../services/conexion.service';
import * as reportes from '../../services/reportes.service';
import * as usuarios from '../../services/usuarios.service';
import { exigirRol } from '../autorizacion';
import { deNegocio, noEncontrado, prohibido } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaReporte, idEntero, validar } from '../validacion';

/**
 * F9 · Administración. Todo exige el rol ADMIN, controlado en cada resolver
 * (fallas 18 y 19 del TP4).
 */
export const resolversAdmin: Resolvers = {
  Query: {
    usuarios: (_padre, _argumentos, contexto) => {
      exigirRol(contexto, ['admin']);
      return usuarios.listar();
    },

    reportePorOrigen: async (_padre, argumentos, contexto) => {
      exigirRol(contexto, ['admin']);
      const filtros = validar(esquemaReporte, argumentos);
      return reportes.porOrigen(filtros);
    },
  },

  Mutation: {
    cambiarRol: async (_padre, { usuarioId, rol }, contexto) => {
      const admin = exigirRol(contexto, ['admin']);
      const id = idEntero(usuarioId);
      if (id === admin.id) throw prohibido('No podés cambiar tu propio rol.');
      if (id === null) throw noEncontrado('El usuario no existe.');

      const actualizado = await usuarios.actualizar(id, { rol });
      if (!actualizado) throw noEncontrado('El usuario no existe.');
      return actualizado;
    },

    probarConexion: (_padre, { host }, contexto) => {
      exigirRol(contexto, ['admin']);
      return deNegocio(() => conexion.probar(host));
    },
  },

  ReporteOrigen: {
    unidades: (fila) => Number(fila.unidades),
    facturado: (fila) => Math.round(Number(fila.facturado)),
  },
};
