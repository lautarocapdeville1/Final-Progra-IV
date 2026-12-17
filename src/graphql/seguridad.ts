import type { GraphQLFormattedError } from 'graphql';

/**
 * Seguridad de la API GraphQL.
 *
 * Por ahora: formatError. Los límites de profundidad, costo, alias, batching
 * y tamaño (fallas 27 a 32) se suman acá.
 */

/** Mensaje para cualquier error no previsto: nunca el original. */
export const MENSAJE_ERROR_INTERNO = 'Error interno del servidor.';

/**
 * Códigos de los errores esperados: los cinco de la consigna y los que usa
 * Apollo para documentos mal formados, inválidos o con variables erróneas.
 */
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

/**
 * formatError de Apollo: se aplica a cada error antes de responder.
 *
 * - Error esperado: se devuelve su mensaje y su código, y nada más (ni
 *   stacktrace ni otras extensiones).
 * - Cualquier otro: el detalle real queda en el log del servidor y el cliente
 *   recibe un mensaje genérico con INTERNAL_SERVER_ERROR (sin stack ni SQL).
 */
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
