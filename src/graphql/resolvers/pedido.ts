import * as pedidos from '../../services/pedidos.service';
import { PERSONAL, exigirRol } from '../autorizacion';
import { deNegocio, noEncontrado } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaNuevoPedido, idEntero, validar } from '../validacion';

/**
 * F4 · crearPedido, F5 · pedido(id) público, F6 · cola de la barra, y los
 * resolvers de Pedido e ItemPedido.
 *
 * El total y los subtotales los calcula el servidor (pedidos.service con
 * calcularPrecio); acá sólo se convierten los NUMERIC de la base a enteros.
 */
export const resolversPedido: Resolvers = {
  EstadoPedido: {
    PENDIENTE: 'abierto',
    EN_PREPARACION: 'preparando',
    LISTO: 'listo',
    ENTREGADO: 'entregado',
    CANCELADO: 'cancelado',
  },

  Query: {
    // Público: conocer el id alcanza para seguir el pedido (F5).
    pedido: async (_padre, { id }) => {
      const numero = idEntero(id);
      const pedido = numero === null ? null : await pedidos.obtener(numero);
      if (!pedido) throw noEncontrado('El pedido no existe.');
      return pedido;
    },

    // F6: sólo el personal ve la cola.
    pedidos: (_padre, { mesaId, estado }, contexto) => {
      exigirRol(contexto, PERSONAL);
      return pedidos.listarPedidos({ mesaId, estado });
    },
  },

  Mutation: {
    crearPedido: async (_padre, { input }) => {
      const pedido = validar(esquemaNuevoPedido, input);
      return deNegocio(() => pedidos.crearPedido(pedido));
    },

    // F6: sólo barista y admin cambian estados, y sólo con transiciones válidas.
    cambiarEstadoPedido: (_padre, { id, estado }, contexto) => {
      exigirRol(contexto, ['barista', 'admin']);
      const numero = idEntero(id);
      if (numero === null) throw noEncontrado('El pedido no existe.');
      return deNegocio(() => pedidos.cambiarEstadoPedido(numero, estado));
    },
  },

  // Relaciones con DataLoader (F10): una consulta por nivel, no por objeto.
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
