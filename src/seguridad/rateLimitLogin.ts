/**
 * Rate limiting del login (protección contra fuerza bruta).
 *
 * Cuenta INTENTOS de login fallidos, no peticiones HTTP. La diferencia importa
 * en GraphQL: una sola petición puede traer cien `login` con alias, y un
 * límite por petición los dejaría pasar a todos (falla 26 del TP final).
 *
 * Hay dos contadores, cada uno con una ventana fija:
 *  - por cuenta: frena a quien prueba muchas contraseñas contra un usuario,
 *    aunque vaya cambiando de IP;
 *  - por IP: frena a quien prueba una contraseña contra muchos usuarios.
 *
 * Los contadores viven en memoria del proceso. Alcanza para una sola
 * instancia; con varias réplicas habría que guardarlos en Redis o similar.
 */

export interface OpcionesRateLimitLogin {
  /** Fallos permitidos por cuenta dentro de la ventana. */
  maxPorCuenta: number;
  /** Fallos permitidos por IP dentro de la ventana. */
  maxPorIp: number;
  /** Duración de la ventana, en milisegundos. */
  ventanaMs: number;
  /** Reloj (inyectable para los tests). */
  ahora?: () => number;
}

export interface EstadoLimite {
  bloqueado: boolean;
  /** Segundos hasta que se levante el bloqueo (0 si no está bloqueado). */
  reintentarEnSegundos: number;
}

export interface RateLimitLogin {
  consultar(ip: string, usuario: string): EstadoLimite;
  registrarFallo(ip: string, usuario: string): void;
  registrarExito(ip: string, usuario: string): void;
  reiniciar(): void;
}

interface Contador {
  fallos: number;
  venceEn: number;
}

export const OPCIONES_POR_DEFECTO: OpcionesRateLimitLogin = {
  maxPorCuenta: 5,
  maxPorIp: 20,
  ventanaMs: 15 * 60 * 1000,
};

function normalizarUsuario(usuario: string): string {
  return usuario.trim().toLowerCase();
}

export function crearRateLimitLogin(
  opciones: OpcionesRateLimitLogin = OPCIONES_POR_DEFECTO
): RateLimitLogin {
  const ahora = opciones.ahora ?? Date.now;
  const porCuenta = new Map<string, Contador>();
  const porIp = new Map<string, Contador>();

  /** Devuelve el contador vigente (o undefined si no hay o ya venció). */
  function vigente(mapa: Map<string, Contador>, clave: string): Contador | undefined {
    const contador = mapa.get(clave);
    if (!contador) return undefined;
    if (contador.venceEn <= ahora()) {
      mapa.delete(clave);
      return undefined;
    }
    return contador;
  }

  function sumar(mapa: Map<string, Contador>, clave: string): void {
    const contador = vigente(mapa, clave);
    if (contador) {
      contador.fallos += 1;
    } else {
      mapa.set(clave, { fallos: 1, venceEn: ahora() + opciones.ventanaMs });
    }
  }

  function segundosHasta(contador: Contador): number {
    return Math.max(1, Math.ceil((contador.venceEn - ahora()) / 1000));
  }

  return {
    consultar(ip, usuario) {
      const cuenta = vigente(porCuenta, normalizarUsuario(usuario));
      const origen = vigente(porIp, ip);

      const bloqueos: Contador[] = [];
      if (cuenta && cuenta.fallos >= opciones.maxPorCuenta) bloqueos.push(cuenta);
      if (origen && origen.fallos >= opciones.maxPorIp) bloqueos.push(origen);

      if (bloqueos.length === 0) return { bloqueado: false, reintentarEnSegundos: 0 };
      return {
        bloqueado: true,
        reintentarEnSegundos: Math.max(...bloqueos.map(segundosHasta)),
      };
    },

    registrarFallo(ip, usuario) {
      sumar(porCuenta, normalizarUsuario(usuario));
      sumar(porIp, ip);
    },

    registrarExito(_ip, usuario) {
      // Un login correcto demuestra que quien entra conoce la contraseña:
      // se limpia el contador de la cuenta. El de la IP se mantiene, para que
      // un atacante no pueda "resetearlo" entrando con una cuenta propia.
      porCuenta.delete(normalizarUsuario(usuario));
    },

    reiniciar() {
      porCuenta.clear();
      porIp.clear();
    },
  };
}

/** Instancia que usa la aplicación (REST y, más adelante, GraphQL). */
export const rateLimitLogin = crearRateLimitLogin();
