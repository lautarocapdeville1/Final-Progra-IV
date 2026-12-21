/** Batería del TP4 contra GraphQL. Todo se ejecuta contra la instalación local. */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'fs';
import path from 'path';

import * as db from '../src/db';
import { app, prepararBase, crearUsuarioDePrueba, limpiarDatosDePrueba } from './helpers';
import { gql, ingresar, CREAR } from './helpers/seguridad';

const CLAVE = 'Sec_Clave_2024!';
const DIR_JS = path.join(__dirname, '..', 'src', 'public', 'js');
const scripts = () =>
  fs.readdirSync(DIR_JS).map((f) => ({ f, codigo: fs.readFileSync(path.join(DIR_JS, f), 'utf8') }));

async function sesionDe(nombre: string, rol: 'admin' | 'barista' | 'cliente') {
  const { id } = await crearUsuarioDePrueba(nombre, CLAVE, rol);
  return { id, ...(await ingresar(nombre, CLAVE)) };
}

async function contar(tabla: 'pedidos' | 'comentarios'): Promise<number> {
  const { rows } = await db.query(`SELECT COUNT(*) AS n FROM ${tabla}`);
  return Number(rows[0].n);
}

async function primerProducto(): Promise<string> {
  const { data } = await gql<{ productos: { id: string }[] }>('{ productos { id } }');
  return data.productos[0].id;
}

before(async () => {
  await prepararBase();
  await limpiarDatosDePrueba();
});

describe('Seguridad · Inyección SQL', () => {
  after(limpiarDatosDePrueba);

  const Q = 'query P($f: FiltroProductos) { productos(filtro: $f) { nombre variedad { nombre } } }';

  test('CA-1: la búsqueda del catálogo no se amplía con SQL', async () => {
    const r = await gql(Q, { f: { texto: "' or '1'='1" } });
    assert.deepEqual(r.data, { productos: [] });
  });

  test('CA-1: el filtro por origen no se amplía con SQL', async () => {
    const r = await gql(Q, { f: { origen: "Colombia' OR '1'='1" } });
    assert.deepEqual(r.data, { productos: [] });
  });

  test('CA-1: el filtro por mesa rechaza SQL', async () => {
    const { cookie } = await sesionDe('sec_sqlmesa', 'admin');
    const r = await gql('query P($m: Int) { pedidos(mesaId: $m) { id } }', { m: "' OR '1'='1" }, cookie);
    assert.equal(r.codigo, 'BAD_USER_INPUT');
  });

  test('CA-1: el reporte no filtra otras tablas con UNION', async () => {
    const { cookie } = await sesionDe('sec_union', 'admin');
    const r = await gql(
      'query R($d: String) { reportePorOrigen(desde: $d) { origen } }',
      { d: "2026-01-01' UNION SELECT password FROM usuarios--" },
      cookie
    );
    assert.equal(r.codigo, 'BAD_USER_INPUT');
    assert.doesNotMatch(r.texto, /\$2[aby]\$/);
  });

  test('CA-1: la aplicación no se conecta como superusuario', async () => {
    const { rows } = await db.query('SELECT rolsuper FROM pg_roles WHERE rolname = current_user');
    assert.equal(rows[0].rolsuper, false);
  });
});

describe('Seguridad · XSS', () => {
  test('CA-2: los errores no devuelven HTML de un argumento', async () => {
    const r = await gql('query P($id: ID!) { producto(id: $id) { id } }', { id: '<script>alert(1)</script>' });
    assert.doesNotMatch(r.texto, /<script/i);
  });

  test('CA-2: una ruta inexistente no refleja la URL', async () => {
    const res = await request(app).get('/api/no-existe/%3Cimg%20onerror%3Dalert(1)%3E');
    assert.equal(res.status, 404);
    assert.doesNotMatch(JSON.stringify(res.body), /no-existe|onerror/i);
  });

  test('CA-2: el error del login no devuelve HTML', async () => {
    const r = await ingresar('<img src=x onerror=alert(1)>', 'x');
    assert.doesNotMatch(r.texto, /<img/i);
  });

  test('CA-2: el cliente no usa innerHTML', () => {
    const malos = scripts().filter((s) => /\.innerHTML\s*=/.test(s.codigo)).map((s) => s.f);
    assert.deepEqual(malos, []);
  });
});

describe('Seguridad · CSRF', () => {
  test('CA-3: sólo graphql.js hace fetch y manda application/json', () => {
    const conFetch = scripts().filter((s) => /\bfetch\(/.test(s.codigo));
    assert.deepEqual(conFetch.map((s) => s.f), ['graphql.js']);
    assert.match(conFetch[0].codigo, /application\/json/);
  });

  test('CA-3: una mutación enviada como formulario se rechaza', async () => {
    const antes = await contar('pedidos');
    const id = await primerProducto();
    const res = await request(app)
      .post('/graphql')
      .type('form')
      .send({ query: `mutation { crearPedido(input: { items: [{ productoId: "${id}", cantidad: 1 }] }) { id } }` });
    assert.equal(res.status, 400);
    assert.equal(await contar('pedidos'), antes);
  });
});

describe('Seguridad · Validación de entrada', () => {
  after(limpiarDatosDePrueba);

  for (const [nombre, cantidad] of [['negativas', -5], ['no numéricas', 'muchos']] as const) {
    test(`CA-4: no se aceptan cantidades ${nombre}`, async () => {
      const antes = await contar('pedidos');
      const r = await gql(CREAR, { i: { items: [{ productoId: await primerProducto(), cantidad }] } });
      assert.equal(r.codigo, 'BAD_USER_INPUT');
      assert.equal(await contar('pedidos'), antes);
    });
  }

  test('CA-4: no se aceptan reseñas sin límite de longitud', async () => {
    const { cookie } = await sesionDe('sec_resena', 'cliente');
    const antes = await contar('comentarios');
    const r = await gql(
      'mutation R($t: String!) { crearResena(texto: $t, puntaje: 5) { id } }',
      { t: 'A'.repeat(5000) },
      cookie
    );
    assert.equal(r.codigo, 'BAD_USER_INPUT');
    assert.equal(await contar('comentarios'), antes);
  });

  test('CA-16: la subida rechaza HTML y path traversal', async () => {
    const { cookie } = await sesionDe('sec_upload', 'admin');
    const csrf = await request(app).get('/api/csrf-token').set('Cookie', cookie);
    const cookies = [cookie, ...[csrf.headers['set-cookie'] ?? []].flat().map((c) => c.split(';')[0])];
    const contenidoBase64 = Buffer.from('<script>alert(1)</script>').toString('base64');

    for (const nombre of ['prueba.html', '../../pwned-prueba.png']) {
      const res = await request(app)
        .post('/api/admin/imagenes')
        .set('Cookie', cookies.join('; '))
        .set('X-CSRF-Token', csrf.body.token ?? csrf.body.csrfToken)
        .send({ nombre, contenidoBase64 });
      assert.equal(res.status, 400);
    }
    assert.ok(!fs.existsSync(path.join(__dirname, '..', '..', 'pwned-prueba.png')));
  });
});

describe('Seguridad · Sesiones y autorización', () => {
  after(limpiarDatosDePrueba);

  test('CA-5: las contraseñas no se guardan en texto plano', async () => {
    const { rows } = await db.query('SELECT password FROM usuarios');
    assert.ok(rows.every((u) => /^\$2[aby]\$\d{2}\$/.test(u.password)));
  });

  test('CA-5: la cookie lleva HttpOnly, SameSite y Secure configurado', async () => {
    const { cruda } = await sesionDe('sec_cookie', 'barista');
    assert.match(cruda, /HttpOnly/i);
    assert.match(cruda, /SameSite/i);
    const fuente = fs.readFileSync(path.join(__dirname, '..', 'src', 'middleware', 'sesion.ts'), 'utf8');
    assert.match(fuente, /secure\s*:/);
  });

  test('CA-5: el id de sesión es aleatorio', async () => {
    await crearUsuarioDePrueba('sec_sid', CLAVE, 'barista');
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) ids.push((await ingresar('sec_sid', CLAVE)).cookie);
    assert.equal(new Set(ids).size, 3);
    assert.ok(ids.every((c) => /^sid=[0-9a-f]{64}$/.test(c)));
  });

  test('CA-5: el logout invalida la sesión en el servidor', async () => {
    const { cookie } = await sesionDe('sec_logout', 'barista');
    const YO = '{ yo { usuario } }';
    assert.deepEqual((await gql(YO, {}, cookie)).data, { yo: { usuario: 'sec_logout' } });
    await gql('mutation { logout }', {}, cookie);
    assert.deepEqual((await gql(YO, {}, cookie)).data, { yo: null });
  });

  test('CA-5: un cliente no accede a la administración', async () => {
    const { cookie } = await sesionDe('sec_autoriz', 'cliente');
    for (const q of ['{ usuarios { id } }', '{ reportePorOrigen { origen } }']) {
      assert.equal((await gql(q, {}, cookie)).codigo, 'FORBIDDEN');
    }
  });

  test('CA-5: un usuario no puede cambiarse el rol', async () => {
    const { id, cookie } = await sesionDe('sec_escalada', 'cliente');
    const r = await gql('mutation C($id: ID!) { cambiarRol(usuarioId: $id, rol: ADMIN) { id } }', { id }, cookie);
    assert.equal(r.codigo, 'FORBIDDEN');
    const { rows } = await db.query('SELECT rol FROM usuarios WHERE id = $1', [id]);
    assert.equal(rows[0].rol, 'cliente');
  });
});

describe('Seguridad · Inyección de comandos', () => {
  after(limpiarDatosDePrueba);

  for (const host of ['127.0.0.1; echo INYECCION', '127.0.0.1 && id']) {
    test(`CA-6: probarConexion rechaza "${host}"`, async () => {
      const { cookie } = await sesionDe('sec_cmd', 'admin');
      const r = await gql('mutation P($h: String!) { probarConexion(host: $h) }', { h: host }, cookie);
      assert.equal(r.codigo, 'BAD_USER_INPUT');
    });
  }
});

describe('Seguridad · Exposición de información', () => {
  test('CA-7: el diagnóstico REST no expone secretos y no existe en GraphQL', async () => {
    const res = await request(app).get('/api/_diagnostico');
    assert.doesNotMatch(JSON.stringify(res.body), /"password"\s*:|DB_PASSWORD|postgres/i);
    assert.equal((await gql('{ diagnostico }')).codigo, 'GRAPHQL_VALIDATION_FAILED');
  });

  test('CA-7: la API no devuelve stack traces', async () => {
    const r = await gql(CREAR, { i: { items: [{ productoId: '999999', cantidad: 1 }] } });
    assert.equal(r.codigo, 'BAD_USER_INPUT');
    assert.doesNotMatch(r.texto, /stacktrace|\bat\s+\S+:\d+:\d+/);
  });

  test('CA-7: el sitio envía cabeceras de seguridad', async () => {
    const { headers } = await request(app).get('/');
    assert.ok(headers['content-security-policy']);
    assert.equal(headers['x-content-type-options'], 'nosniff');
    assert.ok(headers['x-frame-options']);
    assert.ok(headers['referrer-policy']);
  });
});