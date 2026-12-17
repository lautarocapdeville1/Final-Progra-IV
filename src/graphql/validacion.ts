import type { ZodType, ZodTypeDef } from 'zod';
import { z } from 'zod';

import { errorEntrada } from './errores';

/**
 * Validación de la entrada de GraphQL con Zod.
 *
 * GraphQL ya garantiza los tipos básicos (Int, String, enums); Zod agrega
 * rangos, largos y reglas. Los mensajes son fijos y nunca repiten el valor
 * recibido (así no se refleja la entrada del usuario en errors[].message).
 */

const MENSAJE_GENERICO = 'Los datos enviados no son válidos.';

/** Devuelve los datos validados o lanza BAD_USER_INPUT con un mensaje legible. */
export function validar<T>(esquema: ZodType<T, ZodTypeDef, unknown>, datos: unknown): T {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;

  const problema = resultado.error.issues[0];
  const mensajePropio = problema && problema.code !== 'invalid_type' ? problema.message : undefined;
  throw errorEntrada(mensajePropio ?? MENSAJE_GENERICO);
}

/** Id de GraphQL (ID!) que tiene que ser un entero positivo. Devuelve null si no lo es. */
export function idEntero(id: string | number): number | null {
  const texto = String(id);
  if (!/^[1-9]\d{0,9}$/.test(texto)) return null;
  const numero = Number(texto);
  return numero <= 2_147_483_647 ? numero : null;
}

// --- Esquemas ------------------------------------------------------------------

export const esquemaFiltroProductos = z.object({
  tipo: z.string().nullish(),
  origen: z.string().max(50, 'El origen no puede superar los 50 caracteres.').nullish(),
  texto: z.string().max(100, 'El texto de búsqueda no puede superar los 100 caracteres.').nullish(),
  precioMax: z.number().int().min(0, 'El precio máximo no puede ser negativo.').nullish(),
});
