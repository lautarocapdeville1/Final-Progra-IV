/**
 * Validación de entrada del lado del servidor.
 *
 * La validación del HTML (required, maxlength, min/max) sólo ayuda al usuario:
 * cualquiera puede mandar una petición a mano. Por eso tipo, largo y rango se
 * vuelven a validar acá, antes de llegar a los servicios.
 */

/** Largo máximo del nombre de usuario y de la contraseña en el login. */
export const LARGO_MAX_USUARIO = 50;
export const LARGO_MAX_CONTRASENA = 100;

/** ¿Es un texto con un largo entre `min` y `max` (inclusive)? */
export function esTextoValido(valor: unknown, min: number, max: number): valor is string {
  return typeof valor === 'string' && valor.length >= min && valor.length <= max;
}

/** ¿Es un número entero entre `min` y `max` (inclusive)? */
export function esEnteroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= min && valor <= max;
}

export interface Credenciales {
  username: string;
  password: string;
}

/**
 * Valida el cuerpo del login. Devuelve las credenciales o null si no son
 * válidas (tipos raros como objetos o arreglos, vacíos o demasiado largos).
 */
export function validarCredenciales(cuerpo: unknown): Credenciales | null {
  if (typeof cuerpo !== 'object' || cuerpo === null) return null;
  const { username, password } = cuerpo as Record<string, unknown>;

  if (!esTextoValido(username, 1, LARGO_MAX_USUARIO)) return null;
  if (!esTextoValido(password, 1, LARGO_MAX_CONTRASENA)) return null;

  return { username, password };
}
