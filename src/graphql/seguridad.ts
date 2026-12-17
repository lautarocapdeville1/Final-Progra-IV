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

export function formatearError(formateado: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  const codigo = formateado.extensions?.code;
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
