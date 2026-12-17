/**
 * Helper que controla la sesión y el rol en los resolvers.
 */
import { GraphQLError } from 'graphql';
import { describe, expect, test } from 'vitest';

import { exigirRol, exigirSesion } from '../../src/graphql/autorizacion';
import { contextoAnonimo, contextoCon } from '../helpers/graphql';

function codigoDe(funcion: () => unknown): unknown {
  try {
    funcion();
  } catch (error) {
    return (error as GraphQLError).extensions?.code;
  }
  return 'sin error';
}

describe('autorización en los resolvers', () => {
  test('exigirSesion: sin usuario lanza UNAUTHENTICATED', () => {
    expect(codigoDe(() => exigirSesion(contextoAnonimo()))).toBe('UNAUTHENTICATED');
  });

  test('exigirSesion: con usuario lo devuelve', () => {
    const contexto = contextoCon('cliente', 7);
    expect(exigirSesion(contexto)).toBe(contexto.usuario);
  });

  test('exigirRol: sin usuario lanza UNAUTHENTICATED (antes que FORBIDDEN)', () => {
    expect(codigoDe(() => exigirRol(contextoAnonimo(), ['admin']))).toBe('UNAUTHENTICATED');
  });

  test.each([
    ['cliente', ['barista', 'mozo', 'admin'], 'FORBIDDEN'],
    ['mozo', ['barista', 'admin'], 'FORBIDDEN'],
    ['barista', ['admin'], 'FORBIDDEN'],
    ['mozo', ['barista', 'mozo', 'admin'], 'sin error'],
    ['admin', ['admin'], 'sin error'],
  ] as const)('exigirRol: %s con roles %j → %s', (rol, roles, esperado) => {
    expect(codigoDe(() => exigirRol(contextoCon(rol), [...roles]))).toBe(esperado);
  });
});
