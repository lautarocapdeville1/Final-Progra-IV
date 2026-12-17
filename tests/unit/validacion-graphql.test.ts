/**
 * validar(): convierte los errores de Zod en BAD_USER_INPUT legibles.
 */
import { GraphQLError } from 'graphql';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { validar } from '../../src/graphql/validacion';

const esquema = z.object({
  cantidad: z.number().int().min(1, 'La cantidad debe estar entre 1 y 20').max(20, 'La cantidad debe estar entre 1 y 20'),
});

describe('validar (Zod → BAD_USER_INPUT)', () => {
  test('devuelve los datos tipados cuando son válidos', () => {
    expect(validar(esquema, { cantidad: 3 })).toEqual({ cantidad: 3 });
  });

  test('lanza BAD_USER_INPUT con el mensaje del primer problema', () => {
    try {
      validar(esquema, { cantidad: 0 });
      throw new Error('debería haber fallado');
    } catch (error) {
      expect(error).toBeInstanceOf(GraphQLError);
      expect((error as GraphQLError).message).toBe('La cantidad debe estar entre 1 y 20');
      expect((error as GraphQLError).extensions.code).toBe('BAD_USER_INPUT');
    }
  });

  test('un error de tipo sin mensaje propio usa un mensaje genérico en castellano', () => {
    expect(() => validar(esquema, { cantidad: 'muchas' })).toThrowError('Los datos enviados no son válidos.');
  });
});
