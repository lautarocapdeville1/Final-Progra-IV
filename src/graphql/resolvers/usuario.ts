import { rateLimitLogin } from '../../seguridad/rateLimitLogin';
import * as usuarios from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import { demasiadosIntentos, noAutenticado } from '../errores';
import type { Resolvers } from '../generated/tipos';
import { esquemaCredenciales, validar } from '../validacion';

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
      contexto.sesion.cerrar();
      return true;
    },
  },

  Usuario: {
    usuario: (usuario) => usuario.username,
  },
};
