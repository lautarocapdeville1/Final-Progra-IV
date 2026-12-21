import request from 'supertest';
import { app, cookieCruda } from '../helpers';

interface ErrorGql {
  message: string;
  extensions?: { code?: string };
}

export async function gql<T = unknown>(query: string, variables: object = {}, cookie = '') {
  const res = await request(app).post('/graphql').set('Cookie', cookie).send({ query, variables });
  const errores: ErrorGql[] = res.body.errors ?? [];
  return {
    res,
    data: res.body.data as T,
    codigo: errores[0]?.extensions?.code,
    texto: JSON.stringify(res.body),
  };
}

export const LOGIN =
  'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }';
export const CREAR =
  'mutation Crear($i: NuevoPedidoInput!) { crearPedido(input: $i) { id } }';

export async function ingresar(u: string, c: string) {
  const r = await gql(LOGIN, { u, c });
  const cruda = cookieCruda(r.res);
  return { ...r, cruda, cookie: cruda.split(';')[0] };
}