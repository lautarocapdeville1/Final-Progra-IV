import { PERSONAL, exigirRol } from '../autorizacion';
import type { Resolvers } from '../generated/tipos';
import { paginar } from '../paginacion';

export const resolversMesa: Resolvers = {
  Mesa: {
    pedidos: async (mesa, { estado, limite, desplazamiento }, contexto) => {
      exigirRol(contexto, PERSONAL);
      const pedidos = await contexto.loaders.pedidosDeMesa.load({ mesaId: mesa.id, estado: estado ?? null });
      return paginar(pedidos, { limite, desplazamiento });
    },
  },
};