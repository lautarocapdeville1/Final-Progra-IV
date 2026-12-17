import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * GraphQL Code Generator: genera los tipos de TypeScript de los resolvers a
 * partir del esquema SDL, que es la única fuente de verdad.
 *
 *   npm run codegen        regenera src/graphql/generated/tipos.ts
 *   npm run codegen:check  falla si los tipos no están al día
 *
 * - mappers: lo que devuelven los servicios (filas de la base) para cada tipo
 *   del esquema. Así un resolver de campo recibe la fila real como `parent`.
 * - enumValues: valor interno de cada enum (el que se guarda en la base).
 *   Apollo traduce EXPRESO <-> 'espresso', PENDIENTE <-> 'abierto', etc.
 */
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
