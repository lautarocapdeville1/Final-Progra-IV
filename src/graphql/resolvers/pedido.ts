import * as catalogo from '../../services/catalogo.service';
import * as mesas from '../../services/mesas.service';
import * as pedidos from '../../services/pedidos.service';
import { deNegocio } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaNuevoPedido, validar } from '../validacion';

/**
 * F4 · crearPedido, y los resolvers de Pedido e ItemPedido.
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

  Mutation: {
    crearPedido: async (_padre, { input }) => {
      const pedido = validar(esquemaNuevoPedido, input);
      return deNegocio(() => pedidos.crearPedido(pedido));
    },
  },

  Pedido: {
    mesa: (pedido) => (pedido.mesa_id === null ? null : mesas.obtener(pedido.mesa_id)),
    items: (pedido) => pedidos.itemsDe(pedido.id),
    total: (pedido) => Math.round(Number(pedido.total)),
    creadoEn: (pedido) => new Date(pedido.creado_en).toISOString(),
  },

  ItemPedido: {
    producto: async (item) => {
      const [producto] = await catalogo.obtenerVarios([item.producto_id]);
      if (!producto) throw new Error(`Ítem ${item.id} sin producto`);
      return producto;
    },
    subtotal: (item) => Math.round(Number(item.precio_unitario) * item.cantidad),
  },
};
