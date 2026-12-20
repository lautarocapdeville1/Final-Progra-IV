import { GraphQLError, type ValidationContext, type ValidationRule } from 'graphql';

export const MAX_ALIAS = 10;

/** Falla 26: rechaza los documentos con más de MAX_ALIAS alias, antes de ejecutar nada. */
export function limiteDeAlias(maximo: number = MAX_ALIAS): ValidationRule {
  return (contexto: ValidationContext) => {
    let alias = 0;
    return {
      Field(nodo) {
        if (nodo.alias) alias += 1;
      },
      Document: {
        leave() {
          if (alias > maximo) {
            contexto.reportError(new GraphQLError(`La operación supera el máximo de ${maximo} alias.`));
          }
        },
      },
    };
  };
}

export function reglasDeLimites(): ValidationRule[] {
  return [limiteDeAlias()];
}