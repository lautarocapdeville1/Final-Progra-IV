import * as pedidos from '../../services/pedidos.service';
import { PERSONAL, exigirRol } from '../autorizacion';
import { deNegocio, noEncontrado } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { paginar } from '../paginacion';
import { esquemaNuevoPedido, idEntero, validar } from '../validacion';

export const resolversPedido: Resolvers = {
  EstadoPedido: {
    PENDIENTE: 'abierto',
    EN_PREPARACION: 'preparando',
    LISTO: 'listo',
    ENTREGADO: 'entregado',
    CANCELADO: 'cancelado',
  },

  Query: {
    pedido: async (_padre, { id }) => {
      const numero = idEntero(id);
      const pedido = numero === null ? null : await pedidos.obtener(numero);
      if (!pedido) throw noEncontrado('El pedido no existe.');
      return pedido;
    },

    pedidos: async (_padre, { mesaId, estado, limite, desplazamiento }, contexto) => {
      exigirRol(contexto, PERSONAL);
      return paginar(await pedidos.listarPedidos({ mesaId, estado }), { limite, desplazamiento });
    },
  },

  Mutation: {
    crearPedido: async (_padre, { input }) => {
      const pedido = validar(esquemaNuevoPedido, input);
      return deNegocio(() => pedidos.crearPedido(pedido));
    },

    cambiarEstadoPedido: (_padre, { id, estado }, contexto) => {
      exigirRol(contexto, ['barista', 'admin']);
      const numero = idEntero(id);
      if (numero === null) throw noEncontrado('El pedido no existe.');
      return deNegocio(() => pedidos.cambiarEstadoPedido(numero, estado));
    },
  },

  Pedido: {
    mesa: (pedido, _argumentos, { loaders }) => (pedido.mesa_id === null ? null : loaders.mesa.load(pedido.mesa_id)),
    items: (pedido, _argumentos, { loaders }) => loaders.itemsDePedido.load(pedido.id),
    total: (pedido) => Math.round(Number(pedido.total)),
    creadoEn: (pedido) => new Date(pedido.creado_en).toISOString(),
  },

  ItemPedido: {
    producto: async (item, _argumentos, { loaders }) => {
      const producto = await loaders.producto.load(item.producto_id);
      if (!producto) throw new Error(`Ítem ${item.id} sin producto`);
      return producto;
    },
    subtotal: (item) => Math.round(Number(item.precio_unitario) * item.cantidad),
  },
};