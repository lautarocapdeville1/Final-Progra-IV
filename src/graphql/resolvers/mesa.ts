import { PERSONAL, exigirRol } from '../autorizacion';
import type { Resolvers } from '../generated/tipos';

export const resolversMesa: Resolvers = {
  Mesa: {
    pedidos: (mesa, { estado }, contexto) => {
      exigirRol(contexto, PERSONAL);
      return contexto.loaders.pedidosDeMesa.load({ mesaId: mesa.id, estado: estado ?? null });
    },
  },
};
