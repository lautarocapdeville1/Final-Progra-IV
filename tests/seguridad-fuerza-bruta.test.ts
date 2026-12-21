/** Archivo aislado: el bloqueo afectaría a los demás logins. */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';

import { prepararBase, crearUsuarioDePrueba, limpiarDatosDePrueba } from './helpers';
import { ingresar } from './helpers/seguridad';

describe('Seguridad · Fuerza bruta', () => {
  before(prepararBase);
  after(limpiarDatosDePrueba);

  test('CA-7: los intentos repetidos se bloquean', async () => {
    await crearUsuarioDePrueba('sec_brute', 'Sec_Clave_2024!', 'barista');
    let codigo: string | undefined;
    for (let i = 0; i < 10 && codigo !== 'TOO_MANY_REQUESTS'; i++) {
      codigo = (await ingresar('sec_brute', `fallido-${i}`)).codigo;
    }
    assert.equal(codigo, 'TOO_MANY_REQUESTS');
  });

  test('CA-7: tras el bloqueo tampoco se prueba la contraseña', async () => {
    const r = await ingresar('sec_brute', 'Sec_Clave_2024!');
    assert.equal(r.codigo, 'TOO_MANY_REQUESTS');
  });
});