export const LARGO_MAX_USUARIO = 50;
export const LARGO_MAX_CONTRASENA = 100;

export function esTextoValido(valor: unknown, min: number, max: number): valor is string {
  return typeof valor === 'string' && valor.length >= min && valor.length <= max;
}

export function esEnteroEnRango(valor: unknown, min: number, max: number): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= min && valor <= max;
}

export interface Credenciales {
  username: string;
  password: string;
}

export function validarCredenciales(cuerpo: unknown): Credenciales | null {
  if (typeof cuerpo !== 'object' || cuerpo === null) return null;
  const { username, password } = cuerpo as Record<string, unknown>;

  if (!esTextoValido(username, 1, LARGO_MAX_USUARIO)) return null;
  if (!esTextoValido(password, 1, LARGO_MAX_CONTRASENA)) return null;

  return { username, password };
}
