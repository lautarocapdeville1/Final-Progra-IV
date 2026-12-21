import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';

import { prepararBase, crearUsuarioDePrueba, limpiarDatosDePrueba } from './helpers';
import { gql, ingresar } from './helpers/seguridad';

describe('Seguridad · Login', () => {
  before(prepararBase);
  after(limpiarDatosDePrueba);

  test('CA-7: el mensaje no permite enumerar usuarios', async () => {
    await crearUsuarioDePrueba('sec_enum', 'Sec_Clave_2024!', 'barista');
    const a = await ingresar('usuario-que-no-existe', 'x');
    const b = await ingresar('sec_enum', 'equivocada');
    assert.equal(a.codigo, 'UNAUTHENTICATED');
    assert.equal(a.res.body.errors[0].message, b.res.body.errors[0].message);
  });

  for (const payload of ["' OR 1=1 --", "admin'--"]) {
    test(`CA-1: el login no acepta ${payload}`, async () => {
      const r = await ingresar(payload, 'cualquiera');
      assert.equal(r.codigo, 'UNAUTHENTICATED');
      assert.deepEqual((await gql('{ yo { id } }', {}, r.cookie)).data, { yo: null });
    });
  }
});
