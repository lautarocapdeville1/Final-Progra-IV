import { rateLimitLogin } from '../../seguridad/rateLimitLogin';
import * as usuarios from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import { demasiadosIntentos, noAutenticado } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaCredenciales, validar } from '../validacion';

/**
 * F8 · Sesión: login, logout y yo.
 *
 * Mantiene las correcciones del TP4: mismo mensaje si falla el usuario o la
 * contraseña (falla 17), sesión con cookie segura y límite de intentos. El
 * límite se consulta y se registra en CADA login: una operación con muchos
 * login con alias suma un intento por alias (falla 26).
 */
const MENSAJE_CREDENCIALES = 'Usuario o contraseña incorrectos.';

export const resolversUsuario: Resolvers = {
  Rol: { ADMIN: 'admin', BARISTA: 'barista', MOZO: 'mozo', CLIENTE: 'cliente' },

  Query: {
    yo: (_padre, _argumentos, contexto) => contexto.usuario,
  },

  Mutation: {
    login: async (_padre, argumentos, contexto) => {
      const { usuario: nombreDeUsuario, contrasena } = validar(esquemaCredenciales, argumentos);

      if (rateLimitLogin.consultar(contexto.ip, nombreDeUsuario).bloqueado) {
        throw demasiadosIntentos('Demasiados intentos. Probá de nuevo en unos minutos.');
      }

      const encontrado = await usuarios.autenticar(nombreDeUsuario, contrasena);
      if (!encontrado) {
        rateLimitLogin.registrarFallo(contexto.ip, nombreDeUsuario);
        throw noAutenticado(MENSAJE_CREDENCIALES);
      }

      rateLimitLogin.registrarExito(contexto.ip, nombreDeUsuario);
      // Sólo los datos públicos: nunca la fila con el hash de la contraseña.
      const usuario: UsuarioSesion = {
        id: encontrado.id,
        username: encontrado.username,
        rol: encontrado.rol,
        nombre: encontrado.nombre,
      };
      contexto.sesion.iniciar(usuario);
      return usuario;
    },

    logout: (_padre, _argumentos, contexto) => {
      // Siempre true, haya o no sesión: no revela nada.
      contexto.sesion.cerrar();
      return true;
    },
  },

  Usuario: {
    usuario: (usuario) => usuario.username,
  },
};
