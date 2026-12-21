import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { expressMiddleware } from '@apollo/server/express4';
import type { RequestHandler } from 'express';

import config from '../config';
import { crearContexto, type Contexto } from './contexto';
import { typeDefs } from './esquema';
import { reglasDeLimites } from './limites';
import { resolversPara } from './resolvers';
import { formatearError } from './seguridad';

export function crearServidor(entorno: string = config.nodeEnv): ApolloServer<Contexto> {
  return new ApolloServer<Contexto>({
    typeDefs: typeDefs(entorno),
    resolvers: resolversPara(entorno),
    csrfPrevention: true,
    // Falla 29: un arreglo de operaciones por petición esquivaría alias, costo y rate limit.
    allowBatchedHttpRequests: false,
    // Falla 25: la introspección sólo está abierta fuera de producción.
    introspection: entorno !== 'production',
    includeStacktraceInErrorResponses: false,
    // Falla 31: en producción no se sugieren nombres del esquema.
    hideSchemaDetailsFromClientErrors: entorno === 'production',
    // Fallas 26 a 28: límites que se validan antes de ejecutar la operación.
    validationRules: reglasDeLimites(),
    formatError: formatearError,
    plugins: [ApolloServerPluginLandingPageDisabled()],
  });
}

export function middlewareGraphql(): RequestHandler {
  const servidor = crearServidor();
  const listo = servidor.start().then(() => expressMiddleware(servidor, { context: crearContexto }));

  return (req, res, next) => {
    listo.then((middleware) => middleware(req, res, next)).catch(next);
  };
}