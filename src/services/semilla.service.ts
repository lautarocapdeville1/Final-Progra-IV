import bcrypt from 'bcryptjs';

import * as db from '../db';
import config from '../config';
import { CATALOGO } from '../catalogo';
import { MESAS_INICIALES, USUARIOS_INICIALES, inicializarBase } from '../inicializar';

export async function resetear(): Promise<void> {
  await db.query('DELETE FROM pedido_items');
  await db.query('DELETE FROM pedidos');
  await db.query('DELETE FROM comentarios');
  await db.query('DELETE FROM usuarios');
  await db.query('DELETE FROM productos WHERE nombre <> ALL($1::text[])', [CATALOGO.map((p) => p.nombre)]);
  await db.query('DELETE FROM mesas WHERE numero <> ALL($1::int[])', [MESAS_INICIALES]);
}

export async function sembrar(): Promise<void> {
  await inicializarBase();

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
