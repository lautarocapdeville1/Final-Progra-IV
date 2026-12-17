/**
 * Tests unitarios de las funciones de validación de entrada (servidor).
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { esEnteroEnRango, esTextoValido, validarCredenciales } from '../src/validacion';

describe('validacion · esTextoValido', () => {
  test('acepta un texto dentro del largo permitido', () => {
    assert.equal(esTextoValido('hola', 1, 10), true);
  });

  test('rechaza lo que no es texto', () => {
    for (const valor of [undefined, null, 42, {}, [], true]) {
      assert.equal(esTextoValido(valor, 1, 10), false, `aceptó ${JSON.stringify(valor)}`);
    }
  });

  test('rechaza textos más cortos o más largos que el rango', () => {
    assert.equal(esTextoValido('', 1, 10), false);
    assert.equal(esTextoValido('x'.repeat(11), 1, 10), false);
  });
});

describe('validacion · esEnteroEnRango', () => {
  test('acepta los extremos del rango', () => {
    assert.equal(esEnteroEnRango(1, 1, 20), true);
    assert.equal(esEnteroEnRango(20, 1, 20), true);
  });

  test('rechaza decimales, textos y valores fuera de rango', () => {
    for (const valor of [0, 21, 1.5, '3', NaN, Infinity, null]) {
      assert.equal(esEnteroEnRango(valor, 1, 20), false, `aceptó ${String(valor)}`);
    }
  });
});

describe('validacion · validarCredenciales', () => {
  test('devuelve usuario y contraseña cuando son válidos', () => {
    assert.deepEqual(validarCredenciales({ username: 'valentina', password: 'secreta' }), {
      username: 'valentina',
      password: 'secreta',
    });
  });

  test('rechaza un cuerpo ausente o con tipos raros', () => {
    for (const cuerpo of [undefined, null, {}, { username: ['a'], password: 'x' }, { username: 'a', password: { $ne: '' } }]) {
      assert.equal(validarCredenciales(cuerpo), null, `aceptó ${JSON.stringify(cuerpo)}`);
    }
  });

  test('rechaza campos vacíos', () => {
    assert.equal(validarCredenciales({ username: '', password: 'x' }), null);
    assert.equal(validarCredenciales({ username: 'a', password: '' }), null);
  });

  test('rechaza un usuario de más de 50 caracteres o una contraseña de más de 100', () => {
    assert.equal(validarCredenciales({ username: 'a'.repeat(51), password: 'x' }), null);
    assert.equal(validarCredenciales({ username: 'a', password: 'x'.repeat(101) }), null);
  });
});
