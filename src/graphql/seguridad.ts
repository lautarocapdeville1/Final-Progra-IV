import type { GraphQLFormattedError } from 'graphql';

export const MENSAJE_ERROR_INTERNO = 'Error interno del servidor.';

const CODIGOS_ESPERADOS = new Set([
  'BAD_USER_INPUT',
  'NOT_FOUND',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'TOO_MANY_REQUESTS',
  'GRAPHQL_PARSE_FAILED',
  'GRAPHQL_VALIDATION_FAILED',
  'BAD_REQUEST',
  'OPERATION_RESOLUTION_FAILURE',
  'PERSISTED_QUERY_NOT_FOUND',
  'PERSISTED_QUERY_NOT_SUPPORTED',
]);

const CODIGO_DE_VALIDACION = 'GRAPHQL_VALIDATION_FAILED';
const CODIGO_DE_LIMITE = 'TOO_MANY_REQUESTS';

/**
 * Apollo envuelve los errores de las reglas de validación y fuerza
 * GRAPHQL_VALIDATION_FAILED, pero guarda el error original en `originalError`.
 * Una regla sólo puede declarar que superó un límite (TOO_MANY_REQUESTS): no se
 * le deja reasignar cualquier otro código.
 */
function codigoDeLimite(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('originalError' in error)) return undefined;
  const origen = error.originalError;
  if (typeof origen !== 'object' || origen === null || !('extensions' in origen)) return undefined;
  const extensiones = origen.extensions;
  if (typeof extensiones !== 'object' || extensiones === null || !('code' in extensiones)) return undefined;
  return extensiones.code === CODIGO_DE_LIMITE ? CODIGO_DE_LIMITE : undefined;
}

export function formatearError(formateado: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  const codigoFormateado = formateado.extensions?.code;
  const codigo = codigoFormateado === CODIGO_DE_VALIDACION ? (codigoDeLimite(error) ?? codigoFormateado) : codigoFormateado;
  const ubicacion = {
    ...(formateado.locations ? { locations: formateado.locations } : {}),
    ...(formateado.path ? { path: formateado.path } : {}),
  };

  if (typeof codigo === 'string' && CODIGOS_ESPERADOS.has(codigo)) {
    return { message: formateado.message, ...ubicacion, extensions: { code: codigo } };
  }

  console.error('[graphql] error no previsto:', error);
  return { message: MENSAJE_ERROR_INTERNO, ...ubicacion, extensions: { code: 'INTERNAL_SERVER_ERROR' } };
}
