import { NOTAS_ORIGEN } from '../../catalogo';
import * as catalogo from '../../services/catalogo.service';
import type { Resolvers } from '../generated/tipos';
import { esquemaFiltroProductos, idEntero, validar } from '../validacion';

/**
 * F2 · Catálogo con filtros y F3 · Precio del dominio.
 *
 * Resolvers delgados: validan, llaman a catalogo.service y adaptan los
 * nombres de las columnas a los del esquema. El precio NO se calcula acá:
 * viene de calcularPrecio() a través del servicio.
 */
export const resolversProducto: Resolvers = {
  TipoProducto: { EXPRESO: 'espresso', FILTRADO: 'filtrado', PASTELERIA: 'pasteleria' },

  Query: {
    productos: async (_padre, { filtro }) => {
      const { tipo, origen, texto, precioMax } = validar(esquemaFiltroProductos, filtro ?? {});

      const lista = await catalogo.listar({
        tipo: tipo ?? undefined,
        variedad: origen ?? undefined,
        q: texto ?? undefined,
      });

      return precioMax == null ? lista : lista.filter((producto) => producto.precio <= precioMax);
    },

    producto: async (_padre, { id }) => {
      const numero = idEntero(id);
      if (numero === null) return null;

      const producto = await catalogo.obtener(numero);
      return producto && producto.activo ? producto : null;
    },
  },

  Producto: {
    tamanio: (producto) => producto.tamano,
    gramosCafe: (producto) => producto.gramos,
    variedad: (producto) => producto.variedad,
    precio: (producto) => producto.precio,
  },

  Variedad: {
    nombre: (variedad) => variedad,
    descripcion: (variedad) => NOTAS_ORIGEN[variedad],
  },
};
