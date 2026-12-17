import type { ZodType, ZodTypeDef } from 'zod';
import { z } from 'zod';

import { LARGO_MAX_CONTRASENA, LARGO_MAX_USUARIO } from '../validacion';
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

const MENSAJE_CANTIDAD = 'La cantidad debe estar entre 1 y 20';
const MENSAJE_ITEMS = 'El pedido debe tener entre 1 y 20 ítems.';
const MENSAJE_PRODUCTO = 'Uno de los productos no existe.';

export const esquemaNuevoPedido = z.object({
  mesaId: z.number().int().positive('La mesa no existe.').nullish().transform((mesa) => mesa ?? null),
  items: z
    .array(
      z.object({
        productoId: z
          .union([z.string(), z.number()])
          .transform((id, ctx) => {
            const numero = idEntero(id);
            if (numero === null) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, message: MENSAJE_PRODUCTO });
              return z.NEVER;
            }
            return numero;
          }),
        cantidad: z.number().int(MENSAJE_CANTIDAD).min(1, MENSAJE_CANTIDAD).max(20, MENSAJE_CANTIDAD),
      })
    )
    .min(1, MENSAJE_ITEMS)
    .max(20, MENSAJE_ITEMS),
});

const MENSAJE_RESENA = 'La reseña debe tener entre 1 y 500 caracteres.';
const MENSAJE_PUNTAJE = 'El puntaje debe estar entre 1 y 5.';

export const esquemaResena = z.object({
  // Se valida, pero NO se modifica: el texto se guarda tal cual.
  texto: z
    .string()
    .min(1, MENSAJE_RESENA)
    .max(500, MENSAJE_RESENA)
    .refine((texto) => texto.trim().length > 0, MENSAJE_RESENA),
  puntaje: z.number().int(MENSAJE_PUNTAJE).min(1, MENSAJE_PUNTAJE).max(5, MENSAJE_PUNTAJE),
});

const MENSAJE_CREDENCIALES = 'Falta usuario o contraseña.';

/** Mismos límites que el login REST del TP4 (src/validacion.ts). */
export const esquemaCredenciales = z.object({
  usuario: z.string().min(1, MENSAJE_CREDENCIALES).max(LARGO_MAX_USUARIO, MENSAJE_CREDENCIALES),
  contrasena: z.string().min(1, MENSAJE_CREDENCIALES).max(LARGO_MAX_CONTRASENA, MENSAJE_CREDENCIALES),
});

const MENSAJE_FECHA = 'Las fechas tienen que tener el formato AAAA-MM-DD.';

/** Fecha AAAA-MM-DD que existe en el calendario (2026-02-30 no). */
const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, MENSAJE_FECHA)
  .refine((texto) => {
    const valor = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(valor.getTime()) && valor.toISOString().startsWith(texto);
  }, MENSAJE_FECHA);

export const esquemaReporte = z
  .object({
    desde: fecha.nullish().transform((valor) => valor ?? null),
    hasta: fecha.nullish().transform((valor) => valor ?? null),
  })
  .refine(({ desde, hasta }) => desde === null || hasta === null || desde <= hasta, {
    message: 'La fecha desde no puede ser posterior a hasta.',
  });
