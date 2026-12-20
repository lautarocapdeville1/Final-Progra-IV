import { expect, type APIRequestContext } from '@playwright/test';

interface RespuestaGraphql<T> {
  data?: T | null;
  errors?: { message: string }[];
}

/** Ejecuta una operación contra la API real y falla si la respuesta trae errores. */
export async function graphql<T>(
  api: APIRequestContext,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const respuesta = await api.post('/graphql', { data: { query, variables } });
  const cuerpo = (await respuesta.json()) as RespuestaGraphql<T>;
  expect(cuerpo.errors, 'la operación no debería devolver errores').toBeUndefined();
  if (!cuerpo.data) throw new Error('La respuesta no trae data');
  return cuerpo.data;
}

/** Deja la base siempre con los mismos datos iniciales. */
export async function reiniciarBase(api: APIRequestContext): Promise<void> {
  await graphql(api, 'mutation Resetear { resetear }');
  await graphql(api, 'mutation Sembrar { sembrar }');
}

/** Inicia sesión. Con `page.request`, la cookie queda también en la página. */
export async function iniciarSesion(api: APIRequestContext, usuario: string, contrasena: string): Promise<void> {
  await graphql(
    api,
    'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id } }',
    { usuario, contrasena }
  );
}

export interface PedidoApi {
  estado: string;
  total: number;
  mesa: { numero: number } | null;
  items: { cantidad: number; producto: { nombre: string } }[];
}

export async function pedidoPorId(api: APIRequestContext, id: string): Promise<PedidoApi> {
  const { pedido } = await graphql<{ pedido: PedidoApi }>(
    api,
    `query SeguirPedido($id: ID!) {
      pedido(id: $id) { estado total mesa { numero } items { cantidad producto { nombre } } }
    }`,
    { id }
  );
  return pedido;
}

/** El pedido de ejemplo de la consigna: mesa 4, dos espressos medianos de Colombia y un muffin. */
export async function crearPedidoDeEjemplo(api: APIRequestContext): Promise<string> {
  const { crearPedido } = await graphql<{ crearPedido: { id: string } }>(
    api,
    'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
    { input: { mesaId: 4, items: [{ productoId: '5', cantidad: 2 }, { productoId: '19', cantidad: 1 }] } }
  );
  return crearPedido.id;
}
