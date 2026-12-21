export interface OpcionesRateLimitLogin {
  maxPorCuenta: number;
  maxPorIp: number;
  ventanaMs: number;
  ahora?: () => number;
}

export interface EstadoLimite {
  bloqueado: boolean;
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
      porCuenta.delete(normalizarUsuario(usuario));
    },

    reiniciar() {
      porCuenta.clear();
      porIp.clear();
    },
  };
}

export const rateLimitLogin = crearRateLimitLogin();
