import { GraphQLError } from 'graphql';

import { ErrorDeNegocio } from '../services/errores';

/**
 * Errores esperados de la API. Cada uno lleva su `extensions.code` (la
 * tabla de la consigna) y un mensaje en castellano apto para mostrarse al
 * cliente tal cual: nunca incluye la entrada del usuario ni detalles internos.
 */

/** La entrada es inválida (cantidad fuera de rango, mesa inexistente…). Equivale a 400. */
export function errorEntrada(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'BAD_USER_INPUT' } });
}

/** El recurso pedido por id no existe. Equivale a 404. */
export function noEncontrado(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'NOT_FOUND' } });
}

/** La operación requiere sesión y no hay una. Equivale a 401. */
export function noAutenticado(mensaje = 'Necesitás iniciar sesión.'): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'UNAUTHENTICATED' } });
}

/** Hay sesión, pero el rol no alcanza. Equivale a 403. */
export function prohibido(mensaje = 'No tenés permisos para esta operación.'): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'FORBIDDEN' } });
}

/** Se superó el límite de intentos o de costo. Equivale a 429. */
export function demasiadosIntentos(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'TOO_MANY_REQUESTS' } });
}

/**
 * Ejecuta una llamada a un servicio y traduce sus errores de negocio a los
 * códigos de GraphQL. Cualquier otro error sigue de largo hasta formatError,
 * que lo responde como INTERNAL_SERVER_ERROR genérico.
 */
export async function deNegocio<T>(llamada: () => Promise<T>): Promise<T> {
  try {
    return await llamada();
  } catch (error) {
    if (error instanceof ErrorDeNegocio) {
      throw error.tipo === 'entrada' ? errorEntrada(error.message) : noEncontrado(error.message);
    }
    throw error;
  }
}
