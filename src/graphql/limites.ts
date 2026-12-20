import { GraphQLError, Kind, type SelectionSetNode, type ValidationContext, type ValidationRule } from 'graphql';

export const MAX_ALIAS = 10;
export const MAX_PROFUNDIDAD = 6;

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

/**
 * Falla 27: rechaza las operaciones con más de `maximo` niveles de campos.
 * El campo raíz es el nivel 1; los fragmentos no suman niveles por sí mismos.
 */
export function limiteDeProfundidad(maximo: number = MAX_PROFUNDIDAD): ValidationRule {
  return (contexto: ValidationContext) => {
    // Cada fragmento se calcula una sola vez: sin esto, fragmentos encadenados
    // harían exponencial el costo de validar.
    const memo = new Map<string, number>();
    const enCurso = new Set<string>();

    function profundidadDe(seleccion: SelectionSetNode): number {
      let mayor = 0;
      for (const nodo of seleccion.selections) {
        if (nodo.kind === Kind.FIELD) {
          if (nodo.name.value.startsWith('__')) continue;
          const hijos = nodo.selectionSet ? profundidadDe(nodo.selectionSet) : 0;
          mayor = Math.max(mayor, 1 + hijos);
        } else if (nodo.kind === Kind.INLINE_FRAGMENT) {
          mayor = Math.max(mayor, profundidadDe(nodo.selectionSet));
        } else {
          mayor = Math.max(mayor, profundidadDeFragmento(nodo.name.value));
        }
      }
      return mayor;
    }

    function profundidadDeFragmento(nombre: string): number {
      const guardada = memo.get(nombre);
      if (guardada !== undefined) return guardada;
      const fragmento = contexto.getFragment(nombre);
      if (!fragmento || enCurso.has(nombre)) return 0;

      enCurso.add(nombre);
      const profundidad = profundidadDe(fragmento.selectionSet);
      enCurso.delete(nombre);
      memo.set(nombre, profundidad);
      return profundidad;
    }

    return {
      OperationDefinition(operacion) {
        if (profundidadDe(operacion.selectionSet) > maximo) {
          contexto.reportError(
            new GraphQLError(`La operación supera la profundidad máxima de ${maximo} niveles.`)
          );
        }
      },
    };
  };
}

export function reglasDeLimites(): ValidationRule[] {
  return [limiteDeAlias(), limiteDeProfundidad()];
}