import {
  GraphQLError,
  Kind,
  type FieldNode,
  type GraphQLNamedType,
  type SelectionSetNode,
  type ValidationContext,
  type ValidationRule,
} from 'graphql';
import { limiteSuperado } from './errores';

export const MAX_ALIAS = 10;
export const MAX_PROFUNDIDAD = 6;
export const MAX_COSTO = 3000;
const LIMITE_POR_DEFECTO = 20;
const LIMITE_MAXIMO = 50;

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

/**
 * Un tipo con campos (objeto o interfaz). Se reconoce por sus métodos y no con
 * isObjectType(): esas funciones usan instanceof y fallan si Vitest carga otra
 * copia de graphql que la de Apollo.
 */
type TipoConCampos = Extract<GraphQLNamedType, { getFields(): unknown }>;

function tieneCampos(tipo: GraphQLNamedType | null | undefined): tipo is TipoConCampos {
  return !!tipo && 'getFields' in tipo;
}

/** Cuántos elementos puede traer como máximo un campo lista, según su argumento `limite`. */
function multiplicadorDe(campo: FieldNode): number {
  const argumento = campo.arguments?.find((arg) => arg.name.value === 'limite');
  if (!argumento) return LIMITE_POR_DEFECTO;
  if (argumento.value.kind === Kind.INT) {
    return Math.min(Math.max(Number(argumento.value.value), 1), LIMITE_MAXIMO);
  }
  // Una variable: no se conoce su valor al validar, se toma el peor caso.
  return LIMITE_MAXIMO;
}

/**
 * Falla 28: costo estático de la operación. Cada campo cuesta 1 y un campo lista
 * multiplica el costo de sus hijos por la cantidad máxima de elementos.
 */
export function limiteDeCosto(maximo: number = MAX_COSTO): ValidationRule {
  return (contexto: ValidationContext) => {
    const esquema = contexto.getSchema();
    const memo = new Map<string, number>();
    const enCurso = new Set<string>();

    function costoDe(seleccion: SelectionSetNode, tipo: GraphQLNamedType | null): number {
      let total = 0;
      for (const nodo of seleccion.selections) {
        if (nodo.kind === Kind.FIELD) {
          if (nodo.name.value.startsWith('__')) continue;
          const definicion = tieneCampos(tipo) ? tipo.getFields()[nodo.name.value] : undefined;
          // "[Pedido!]!" -> nombre "Pedido", lista true
          const texto = definicion ? String(definicion.type) : '';
          const esLista = texto.replace(/!$/, '').startsWith('[');
          const tipoCampo = texto ? esquema.getType(texto.replace(/[[\]!]/g, '')) : null;
          const hijos = nodo.selectionSet && tipoCampo ? costoDe(nodo.selectionSet, tipoCampo) : 0;
          total += 1 + (esLista ? multiplicadorDe(nodo) : 1) * hijos;
        } else if (nodo.kind === Kind.INLINE_FRAGMENT) {
          const condicion = nodo.typeCondition ? esquema.getType(nodo.typeCondition.name.value) : tipo;
          total += costoDe(nodo.selectionSet, condicion ?? tipo);
        } else {
          total += costoDeFragmento(nodo.name.value);
        }
      }
      return total;
    }

    function costoDeFragmento(nombre: string): number {
      const guardado = memo.get(nombre);
      if (guardado !== undefined) return guardado;
      const fragmento = contexto.getFragment(nombre);
      if (!fragmento || enCurso.has(nombre)) return 0;

      const condicion = esquema.getType(fragmento.typeCondition.name.value);
      enCurso.add(nombre);
      const costo = costoDe(fragmento.selectionSet, condicion ?? null);
      enCurso.delete(nombre);
      memo.set(nombre, costo);
      return costo;
    }

    return {
      OperationDefinition(operacion) {
        const raiz =
          operacion.operation === 'mutation'
            ? esquema.getMutationType()
            : operacion.operation === 'subscription'
              ? esquema.getSubscriptionType()
              : esquema.getQueryType();
        if (costoDe(operacion.selectionSet, raiz ?? null) > maximo) {
          contexto.reportError(limiteSuperado('La operación supera el costo máximo permitido.'));
        }
      },
    };
  };
}

export function reglasDeLimites(): ValidationRule[] {
  return [limiteDeAlias(), limiteDeProfundidad(), limiteDeCosto()];
}