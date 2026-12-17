/**
 * F1 · formatError: los errores no filtran detalles internos.
 */
import { GraphQLError, type GraphQLFormattedError } from 'graphql';
import { describe, expect, test, vi } from 'vitest';

import { errorEntrada } from '../../src/graphql/errores';
import { formatearError } from '../../src/graphql/seguridad';

describe('F1 · formatError', () => {
  test('CA-7: un error no previsto se responde genérico, sin stack ni SQL', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const original = new Error('relation "usuarios" does not exist');
    const formateado: GraphQLFormattedError = {
      message: original.message,
      path: ['usuarios'],
      extensions: { code: 'INTERNAL_SERVER_ERROR', stacktrace: ['Error: relation "usuarios"…', '    at db.ts:12'] },
    };

    const resultado = formatearError(formateado, original);

    expect(resultado.message).toBe('Error interno del servidor.');
    expect(resultado.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    expect(resultado.path).toEqual(['usuarios']);
    expect(resultado.message).not.toMatch(/relation|does not exist/);
    expect(JSON.stringify(resultado)).not.toMatch(/relation|stacktrace|db\.ts/);
  });

  test('CA-7: un error sin código también se trata como no previsto', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const resultado = formatearError({ message: 'TypeError: x is undefined' }, new TypeError('x is undefined'));

    expect(resultado).toMatchObject({ message: 'Error interno del servidor.', extensions: { code: 'INTERNAL_SERVER_ERROR' } });
  });

  test('CA-8: un error esperado conserva su mensaje y su código, sin otras extensiones', () => {
    const error = errorEntrada('La cantidad debe estar entre 1 y 20');
    const formateado: GraphQLFormattedError = {
      ...error.toJSON(),
      path: ['crearPedido'],
      extensions: { ...error.extensions, stacktrace: ['…'] },
    };

    const resultado = formatearError(formateado, error);

    expect(resultado).toEqual({
      message: 'La cantidad debe estar entre 1 y 20',
      path: ['crearPedido'],
      extensions: { code: 'BAD_USER_INPUT' },
    });
  });

  test('CA-8: los helpers de errores usan los códigos de la consigna', async () => {
    const errores = await import('../../src/graphql/errores');
    const codigos = [
      errores.errorEntrada('x'),
      errores.noEncontrado('x'),
      errores.noAutenticado(),
      errores.prohibido(),
      errores.demasiadosIntentos('x'),
    ].map((e: GraphQLError) => e.extensions.code);

    expect(codigos).toEqual(['BAD_USER_INPUT', 'NOT_FOUND', 'UNAUTHENTICATED', 'FORBIDDEN', 'TOO_MANY_REQUESTS']);
  });
});
