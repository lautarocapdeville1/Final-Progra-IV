import type { ZodType, ZodTypeDef } from 'zod';
import { z } from 'zod';

import { LARGO_MAX_CONTRASENA, LARGO_MAX_USUARIO } from '../validacion';
import { errorEntrada } from './errores';

const MENSAJE_GENERICO = 'Los datos enviados no son válidos.';

export function validar<T>(esquema: ZodType<T, ZodTypeDef, unknown>, datos: unknown): T {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;

  const problema = resultado.error.issues[0];
  const mensajePropio = problema && problema.code !== 'invalid_type' ? problema.message : undefined;
  throw errorEntrada(mensajePropio ?? MENSAJE_GENERICO);
}

export function idEntero(id: string | number): number | null {
  const texto = String(id);
  if (!/^[1-9]\d{0,9}$/.test(texto)) return null;
  const numero = Number(texto);
  return numero <= 2_147_483_647 ? numero : null;
}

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
  texto: z
    .string()
    .min(1, MENSAJE_RESENA)
    .max(500, MENSAJE_RESENA)
    .refine((texto) => texto.trim().length > 0, MENSAJE_RESENA),
  puntaje: z.number().int(MENSAJE_PUNTAJE).min(1, MENSAJE_PUNTAJE).max(5, MENSAJE_PUNTAJE),
});

const MENSAJE_CREDENCIALES = 'Falta usuario o contraseña.';

export const esquemaCredenciales = z.object({
  usuario: z.string().min(1, MENSAJE_CREDENCIALES).max(LARGO_MAX_USUARIO, MENSAJE_CREDENCIALES),
  contrasena: z.string().min(1, MENSAJE_CREDENCIALES).max(LARGO_MAX_CONTRASENA, MENSAJE_CREDENCIALES),
});

const MENSAJE_FECHA = 'Las fechas tienen que tener el formato AAAA-MM-DD.';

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

export const LIMITE_MAXIMO = 50;

export const esquemaPaginacion = z.object({
  limite: z
    .number()
    .int('El límite debe estar entre 1 y 50.')
    .min(1, 'El límite debe estar entre 1 y 50.')
    .max(LIMITE_MAXIMO, 'El límite debe estar entre 1 y 50.'),
  desplazamiento: z.number().int('El desplazamiento no puede ser negativo.').min(0, 'El desplazamiento no puede ser negativo.'),
});