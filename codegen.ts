import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  overwrite: true,
  schema: ['src/graphql/schema.graphql', 'src/graphql/schema.test.graphql'],
  generates: {
    'src/graphql/generated/tipos.ts': {
      plugins: [
        { add: { content: '/* Archivo generado por GraphQL Code Generator (npm run codegen). No editar a mano. */' } },
        'typescript',
        'typescript-resolvers',
      ],
      config: {
        useTypeImports: true,
        contextType: '../contexto#Contexto',
        useIndexSignature: true,
        mapperTypeSuffix: 'Fila',
        enumsAsTypes: true,
        scalars: {
          ID: { input: 'string', output: 'string | number' },
        },
        mappers: {
          Producto: '../../tipos#ProductoConPrecio',
          Variedad: '../../tipos#Variedad',
          Pedido: '../../tipos#Pedido',
          ItemPedido: '../../tipos#PedidoItem',
          Mesa: '../../tipos#Mesa',
          Resena: '../../tipos#Comentario',
          Usuario: '../../tipos#UsuarioSesion',
          ReporteOrigen: '../../services/reportes.service#ReporteOrigen',
        },
        enumValues: {
          TipoProducto: { EXPRESO: 'espresso', FILTRADO: 'filtrado', PASTELERIA: 'pasteleria' },
          EstadoPedido: {
            PENDIENTE: 'abierto',
            EN_PREPARACION: 'preparando',
            LISTO: 'listo',
            ENTREGADO: 'entregado',
            CANCELADO: 'cancelado',
          },
          Rol: { ADMIN: 'admin', BARISTA: 'barista', MOZO: 'mozo', CLIENTE: 'cliente' },
        },
      },
    },
  },
};

export default config;
