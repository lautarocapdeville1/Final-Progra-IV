/**
 * Helpers para probar resolvers con server.executeOperation (sin HTTP).
 */
import type { ApolloServer } from '@apollo/server';
import type { GraphQLFormattedError } from 'graphql';

import type { Contexto } from '../../src/graphql/contexto';
import { crearLoaders } from '../../src/graphql/loaders';
import type { Rol, UsuarioSesion } from '../../src/tipos';

export interface Resultado<T> {
  data: T | null | undefined;
  errors: readonly GraphQLFormattedError[] | undefined;
}

/** Ejecuta una operación y devuelve data y errors (respuesta simple, no incremental). */
export async function ejecutar<T = Record<string, unknown>>(
  servidor: ApolloServer<Contexto>,
  query: string,
  variables: Record<string, unknown> = {},
  contexto: Contexto = contextoAnonimo()
): Promise<Resultado<T>> {
  // Loaders nuevos en cada operación, como en el servidor real (una petición = un contexto).
  const contextValue: Contexto = { ...contexto, loaders: crearLoaders() };
  const respuesta = await servidor.executeOperation<T>({ query, variables }, { contextValue });
  if (respuesta.body.kind !== 'single') throw new Error('Se esperaba una respuesta simple');
  return { data: respuesta.body.singleResult.data, errors: respuesta.body.singleResult.errors };
}

/** Código del primer error (o undefined si no hubo errores). */
export function codigo<T>(resultado: Resultado<T>): unknown {
  return resultado.errors?.[0]?.extensions?.code;
}

export interface SesionFalsa {
  iniciadas: UsuarioSesion[];
  cerradas: number;
}

/** Contexto anónimo con un manejo de sesión falso que registra las llamadas. */
export function contextoAnonimo(ip = '10.0.0.1'): Contexto & { registro: SesionFalsa } {
  const registro: SesionFalsa = { iniciadas: [], cerradas: 0 };
  return {
    usuario: null,
    ip,
    registro,
    loaders: crearLoaders(),
    sesion: {
      iniciar: (usuario) => {
        registro.iniciadas.push(usuario);
      },
      cerrar: () => {
        registro.cerradas += 1;
      },
    },
  };
}

/** Contexto de un usuario logueado con el rol indicado. */
export function contextoCon(rol: Rol, id = 1000): Contexto & { registro: SesionFalsa } {
  return { ...contextoAnonimo(), usuario: { id, username: `${rol}_test`, rol, nombre: `${rol} de prueba` } };
}
