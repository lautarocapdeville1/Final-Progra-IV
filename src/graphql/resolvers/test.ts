import * as semilla from '../../services/semilla.service';
import { prohibido } from '../errores';
import type { Resolvers } from '../generated/tipos';

/**
 * Resolvers de las mutaciones que sólo existen con NODE_ENV=test.
 *
 * Además de no estar en el esquema de producción, cada resolver vuelve a
 * mirar el entorno al ejecutarse (defensa en profundidad).
 */
function exigirEntornoDeTest(): void {
  if (process.env.NODE_ENV !== 'test') throw prohibido('Operación disponible sólo en el entorno de test.');
}

export const resolversDeTest: Resolvers = {
  Mutation: {
    resetear: async () => {
      exigirEntornoDeTest();
      await semilla.resetear();
      return true;
    },
    sembrar: async () => {
      exigirEntornoDeTest();
      await semilla.sembrar();
      return true;
    },
  },
};
