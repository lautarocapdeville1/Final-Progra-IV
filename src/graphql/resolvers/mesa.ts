import { PERSONAL, exigirRol } from '../autorizacion';
import type { Resolvers } from '../generated/tipos';

/**
 * Resolvers de Mesa.
 *
 * Mesa.pedidos controla el rol en su PROPIO resolver: aunque se llegue desde
 * una query pública (pedido { mesa { pedidos } }), sólo el personal ve los
 * pedidos de los demás clientes (falla 30).
 */
export const resolversMesa: Resolvers = {
  Mesa: {
    pedidos: (mesa, { estado }, contexto) => {
      // Primero el rol: un anónimo no llega a disparar la consulta.
      exigirRol(contexto, PERSONAL);
      return contexto.loaders.pedidosDeMesa.load({ mesaId: mesa.id, estado: estado ?? null });
    },
  },
};
