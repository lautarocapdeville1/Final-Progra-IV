import { GraphQLError } from 'graphql';

import { ErrorDeNegocio } from '../services/errores';

export function errorEntrada(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'BAD_USER_INPUT' } });
}

export function noEncontrado(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'NOT_FOUND' } });
}

export function noAutenticado(mensaje = 'Necesitás iniciar sesión.'): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'UNAUTHENTICATED' } });
}

export function prohibido(mensaje = 'No tenés permisos para esta operación.'): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'FORBIDDEN' } });
}

export function limiteSuperado(mensaje: string): GraphQLError {
  return new GraphQLError(mensaje, { extensions: { code: 'TOO_MANY_REQUESTS' } });
}

export function demasiadosIntentos(mensaje: string): GraphQLError {
  return limiteSuperado(mensaje);
}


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
