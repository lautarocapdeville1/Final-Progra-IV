import { describe, expect, test } from 'vitest';
import { buildSchema, isEnumType, isObjectType, type GraphQLSchema } from 'graphql';

import { typeDefs } from '../../src/graphql/esquema';

function esquema(entorno: string): GraphQLSchema {
  return buildSchema(typeDefs(entorno).join('\n'));
}

function campos(schema: GraphQLSchema, tipo: string): string[] {
  const definicion = schema.getType(tipo);
  if (!isObjectType(definicion)) throw new Error(`${tipo} no es un tipo objeto`);
  return Object.keys(definicion.getFields()).sort();
}

function valores(schema: GraphQLSchema, nombre: string): string[] {
  const definicion = schema.getType(nombre);
  if (!isEnumType(definicion)) throw new Error(`${nombre} no es un enum`);
  return definicion.getValues().map((v) => v.name);
}

describe('esquema SDL (src/graphql/schema.graphql)', () => {
  const produccion = esquema('production');

  test('compila sin errores', () => {
    expect(produccion.getQueryType()?.name).toBe('Query');
    expect(produccion.getMutationType()?.name).toBe('Mutation');
  });

  test('publica todas las queries del esquema de referencia', () => {
    expect(campos(produccion, 'Query')).toEqual(
      ['pedido', 'pedidos', 'producto', 'productos', 'reportePorOrigen', 'resenas', 'usuarios', 'yo'].sort()
    );
  });

  test('publica todas las mutaciones del esquema de referencia', () => {
    expect(campos(produccion, 'Mutation')).toEqual(
      ['cambiarEstadoPedido', 'cambiarRol', 'crearPedido', 'crearResena', 'login', 'logout', 'probarConexion'].sort()
    );
  });

  test('los enums tienen los valores del esquema de referencia', () => {
    expect(valores(produccion, 'TipoProducto')).toEqual(['EXPRESO', 'FILTRADO', 'PASTELERIA']);
    expect(valores(produccion, 'EstadoPedido')).toEqual(['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO']);
    expect(valores(produccion, 'Rol')).toEqual(['ADMIN', 'BARISTA', 'MOZO', 'CLIENTE']);
  });

  test('Pedido.mesa y Mesa.pedidos son relaciones navegables', () => {
    expect(campos(produccion, 'Pedido')).toContain('mesa');
    expect(campos(produccion, 'Mesa')).toContain('pedidos');
  });

  test('Usuario no expone la contraseña', () => {
    expect(campos(produccion, 'Usuario')).toEqual(['id', 'rol', 'usuario']);
  });
});
