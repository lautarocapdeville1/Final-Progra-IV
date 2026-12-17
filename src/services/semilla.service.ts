import bcrypt from 'bcryptjs';

import * as db from '../db';
import config from '../config';
import { CATALOGO } from '../catalogo';
import { MESAS_INICIALES, USUARIOS_INICIALES, inicializarBase } from '../inicializar';

/**
 * Datos de prueba para los E2E (sólo con NODE_ENV=test).
 *
 * resetear() borra lo que dejan los tests y sembrar() vuelve a los datos
 * iniciales. Juntas dejan siempre la misma base, con los mismos ids de
 * producto y de mesa, para que los E2E arranquen igual.
 *
 * Sólo usa SELECT/INSERT/UPDATE/DELETE: funciona con el usuario origen_app,
 * que no tiene permisos de TRUNCATE ni para reiniciar secuencias.
 */

export async function resetear(): Promise<void> {
  await db.query('DELETE FROM pedido_items');
  await db.query('DELETE FROM pedidos');
  await db.query('DELETE FROM comentarios');
  await db.query('DELETE FROM usuarios');
  await db.query('DELETE FROM productos WHERE nombre <> ALL($1::text[])', [CATALOGO.map((p) => p.nombre)]);
  await db.query('DELETE FROM mesas WHERE numero <> ALL($1::int[])', [MESAS_INICIALES]);
}

export async function sembrar(): Promise<void> {
  // Inserta lo que falte (usuarios, mesas y catálogo)…
  await inicializarBase();

  // …y restaura lo que un test pudo haber cambiado.
  for (const usuario of USUARIOS_INICIALES) {
    await db.query('UPDATE usuarios SET password = $1, rol = $2, nombre = $3 WHERE username = $4', [
      await bcrypt.hash(usuario.password, config.bcryptRounds),
      usuario.rol,
      usuario.nombre,
      usuario.username,
    ]);
  }

  for (const producto of CATALOGO) {
    await db.query(
      `UPDATE productos
          SET tipo = $2, variedad = $3, tamano = $4, gramos = $5, precio_base = $6,
              precio_por_gramo = $7, descripcion = $8, activo = true
        WHERE nombre = $1`,
      [
        producto.nombre,
        producto.tipo,
        producto.variedad,
        producto.tamano,
        producto.gramos,
        producto.precio_base,
        producto.precio_por_gramo,
        producto.descripcion,
      ]
    );
  }
}
