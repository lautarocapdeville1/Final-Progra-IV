import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { expressMiddleware } from '@apollo/server/express4';
import type { RequestHandler } from 'express';

import config from '../config';
import { crearContexto, type Contexto } from './contexto';
import { typeDefs } from './esquema';
import { resolversPara } from './resolvers';
import { formatearError } from './seguridad';

/** Arma el servidor de Apollo con el esquema y los resolvers. */
export function crearServidor(entorno: string = config.nodeEnv): ApolloServer<Contexto> {
  return new ApolloServer<Contexto>({
    typeDefs: typeDefs(entorno),
    resolvers: resolversPara(entorno),
    // Exige Content-Type: application/json o una cabecera propia: un
    // formulario de otro sitio no puede mandar una operación (CSRF).
    csrfPrevention: true,
    includeStacktraceInErrorResponses: false,
    formatError: formatearError,
    // Sin Sandbox ni Playground.
    plugins: [ApolloServerPluginLandingPageDisabled()],
  });
}

/**
 * Middleware de Express para POST /graphql.
 *
 * Apollo necesita `await server.start()` antes de atender. El arranque se
 * dispara una sola vez y cada petición espera a que termine: así app.ts
 * sigue exportando la app de forma sincrónica.
 */
export function middlewareGraphql(): RequestHandler {
  const servidor = crearServidor();
  const listo = servidor.start().then(() => expressMiddleware(servidor, { context: crearContexto }));

  return (req, res, next) => {
    listo.then((middleware) => middleware(req, res, next)).catch(next);
  };
}
