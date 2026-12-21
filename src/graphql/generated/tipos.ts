/* Archivo generado por GraphQL Code Generator (npm run codegen). No editar a mano. */
import type { GraphQLResolveInfo } from 'graphql';
import type { ProductoConPrecio as ProductoConPrecioFila, Variedad as VariedadFila, Pedido as PedidoFila, PedidoItem as PedidoItemFila, Mesa as MesaFila, Comentario as ComentarioFila, UsuarioSesion as UsuarioSesionFila } from '../../tipos';
import type { ReporteOrigen as ReporteOrigenFila } from '../../services/reportes.service';
import type { Contexto } from '../contexto';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string | number; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
};

export type EstadoPedido =
  | 'cancelado'
  | 'entregado'
  | 'preparando'
  | 'listo'
  | 'abierto';

export type FiltroProductos = {
  origen?: InputMaybe<Scalars['String']['input']>;
  precioMax?: InputMaybe<Scalars['Int']['input']>;
  texto?: InputMaybe<Scalars['String']['input']>;
  tipo?: InputMaybe<TipoProducto>;
};

export type ItemPedido = {
  __typename?: 'ItemPedido';
  cantidad: Scalars['Int']['output'];
  producto: Producto;
  subtotal: Scalars['Int']['output'];
};

export type ItemPedidoInput = {
  cantidad: Scalars['Int']['input'];
  productoId: Scalars['ID']['input'];
};

export type Mesa = {
  __typename?: 'Mesa';
  id: Scalars['ID']['output'];
  numero: Scalars['Int']['output'];
  /** Pedidos de la mesa. Sólo para el personal (BARISTA, MOZO, ADMIN). */
  pedidos: Array<Pedido>;
};


export type MesaPedidosArgs = {
  desplazamiento?: InputMaybe<Scalars['Int']['input']>;
  estado?: InputMaybe<EstadoPedido>;
  limite?: InputMaybe<Scalars['Int']['input']>;
};

export type Mutation = {
  __typename?: 'Mutation';
  /** BARISTA, ADMIN. */
  cambiarEstadoPedido: Pedido;
  /** ADMIN. Nadie puede cambiarse su propio rol. */
  cambiarRol: Usuario;
  crearPedido: Pedido;
  /** Requiere sesión. */
  crearResena: Resena;
  login: Usuario;
  logout: Scalars['Boolean']['output'];
  /** ADMIN. El host se valida contra una lista blanca. */
  probarConexion: Scalars['Boolean']['output'];
  /** Borra los pedidos, las reseñas, los usuarios y lo que hayan creado los tests. */
  resetear: Scalars['Boolean']['output'];
  /** Carga los usuarios, el catálogo y las mesas iniciales. */
  sembrar: Scalars['Boolean']['output'];
};


export type MutationCambiarEstadoPedidoArgs = {
  estado: EstadoPedido;
  id: Scalars['ID']['input'];
};


export type MutationCambiarRolArgs = {
  rol: Rol;
  usuarioId: Scalars['ID']['input'];
};


export type MutationCrearPedidoArgs = {
  input: NuevoPedidoInput;
};


export type MutationCrearResenaArgs = {
  puntaje: Scalars['Int']['input'];
  texto: Scalars['String']['input'];
};


export type MutationLoginArgs = {
  contrasena: Scalars['String']['input'];
  usuario: Scalars['String']['input'];
};


export type MutationProbarConexionArgs = {
  host: Scalars['String']['input'];
};

export type NuevoPedidoInput = {
  items: Array<ItemPedidoInput>;
  /** Opcional: sin mesa, el pedido es para retirar en la barra. */
  mesaId?: InputMaybe<Scalars['Int']['input']>;
};

export type Pedido = {
  __typename?: 'Pedido';
  /** Fecha de creación en ISO 8601. */
  creadoEn: Scalars['String']['output'];
  estado: EstadoPedido;
  id: Scalars['ID']['output'];
  items: Array<ItemPedido>;
  /** null = para retirar en la barra. */
  mesa?: Maybe<Mesa>;
  total: Scalars['Int']['output'];
};

export type Producto = {
  __typename?: 'Producto';
  gramosCafe?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  nombre: Scalars['String']['output'];
  /** Resultado de calcularPrecio(), en pesos. */
  precio: Scalars['Int']['output'];
  tamanio?: Maybe<Scalars['String']['output']>;
  tipo: TipoProducto;
  variedad?: Maybe<Variedad>;
};

export type Query = {
  __typename?: 'Query';
  /** Público: conocer el id alcanza para seguir el pedido. */
  pedido?: Maybe<Pedido>;
  /** BARISTA, MOZO, ADMIN. */
  pedidos: Array<Pedido>;
  /** null si el producto no existe. */
  producto?: Maybe<Producto>;
  productos: Array<Producto>;
  /** ADMIN. Fechas en ISO 8601 (AAAA-MM-DD). */
  reportePorOrigen: Array<ReporteOrigen>;
  resenas: Array<Resena>;
  /** ADMIN. */
  usuarios: Array<Usuario>;
  /** Usuario de la sesión actual, o null. */
  yo?: Maybe<Usuario>;
};


export type QueryPedidoArgs = {
  id: Scalars['ID']['input'];
};


export type QueryPedidosArgs = {
  desplazamiento?: InputMaybe<Scalars['Int']['input']>;
  estado?: InputMaybe<EstadoPedido>;
  limite?: InputMaybe<Scalars['Int']['input']>;
  mesaId?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryProductoArgs = {
  id: Scalars['ID']['input'];
};


export type QueryProductosArgs = {
  desplazamiento?: InputMaybe<Scalars['Int']['input']>;
  filtro?: InputMaybe<FiltroProductos>;
  limite?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryReportePorOrigenArgs = {
  desde?: InputMaybe<Scalars['String']['input']>;
  hasta?: InputMaybe<Scalars['String']['input']>;
};


export type QueryResenasArgs = {
  desplazamiento?: InputMaybe<Scalars['Int']['input']>;
  limite?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryUsuariosArgs = {
  desplazamiento?: InputMaybe<Scalars['Int']['input']>;
  limite?: InputMaybe<Scalars['Int']['input']>;
};

export type ReporteOrigen = {
  __typename?: 'ReporteOrigen';
  facturado: Scalars['Int']['output'];
  origen: Scalars['String']['output'];
  unidades: Scalars['Int']['output'];
};

export type Resena = {
  __typename?: 'Resena';
  autor: Scalars['String']['output'];
  creadaEn: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  puntaje: Scalars['Int']['output'];
  texto: Scalars['String']['output'];
};

export type Rol =
  | 'admin'
  | 'barista'
  | 'cliente'
  | 'mozo';

export type TipoProducto =
  | 'espresso'
  | 'filtrado'
  | 'pasteleria';

export type Usuario = {
  __typename?: 'Usuario';
  id: Scalars['ID']['output'];
  rol: Rol;
  usuario: Scalars['String']['output'];
};

/** Origen del café (Brasil, Colombia, Etiopía) con sus notas de cata. */
export type Variedad = {
  __typename?: 'Variedad';
  descripcion: Scalars['String']['output'];
  nombre: Scalars['String']['output'];
};

export type WithIndex<TObject> = TObject & Record<string, any>;
export type ResolversObject<TObject> = WithIndex<TObject>;

export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;





/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = ResolversObject<{
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  EstadoPedido: EstadoPedido;
  FiltroProductos: FiltroProductos;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  ItemPedido: ResolverTypeWrapper<PedidoItemFila>;
  ItemPedidoInput: ItemPedidoInput;
  Mesa: ResolverTypeWrapper<MesaFila>;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  NuevoPedidoInput: NuevoPedidoInput;
  Pedido: ResolverTypeWrapper<PedidoFila>;
  Producto: ResolverTypeWrapper<ProductoConPrecioFila>;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  ReporteOrigen: ResolverTypeWrapper<ReporteOrigenFila>;
  Resena: ResolverTypeWrapper<ComentarioFila>;
  Rol: Rol;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  TipoProducto: TipoProducto;
  Usuario: ResolverTypeWrapper<UsuarioSesionFila>;
  Variedad: ResolverTypeWrapper<VariedadFila>;
}>;

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = ResolversObject<{
  Boolean: Scalars['Boolean']['output'];
  FiltroProductos: FiltroProductos;
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  ItemPedido: PedidoItemFila;
  ItemPedidoInput: ItemPedidoInput;
  Mesa: MesaFila;
  Mutation: Record<PropertyKey, never>;
  NuevoPedidoInput: NuevoPedidoInput;
  Pedido: PedidoFila;
  Producto: ProductoConPrecioFila;
  Query: Record<PropertyKey, never>;
  ReporteOrigen: ReporteOrigenFila;
  Resena: ComentarioFila;
  String: Scalars['String']['output'];
  Usuario: UsuarioSesionFila;
  Variedad: VariedadFila;
}>;

export type EstadoPedidoResolvers = { CANCELADO: 'cancelado', ENTREGADO: 'entregado', EN_PREPARACION: 'preparando', LISTO: 'listo', PENDIENTE: 'abierto' };

export type ItemPedidoResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['ItemPedido'] = ResolversParentTypes['ItemPedido']> = ResolversObject<{
  cantidad?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  producto?: Resolver<ResolversTypes['Producto'], ParentType, ContextType>;
  subtotal?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
}>;

export type MesaResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Mesa'] = ResolversParentTypes['Mesa']> = ResolversObject<{
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  numero?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pedidos?: Resolver<Array<ResolversTypes['Pedido']>, ParentType, ContextType, RequireFields<MesaPedidosArgs, 'desplazamiento' | 'limite'>>;
}>;

export type MutationResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = ResolversObject<{
  cambiarEstadoPedido?: Resolver<ResolversTypes['Pedido'], ParentType, ContextType, RequireFields<MutationCambiarEstadoPedidoArgs, 'estado' | 'id'>>;
  cambiarRol?: Resolver<ResolversTypes['Usuario'], ParentType, ContextType, RequireFields<MutationCambiarRolArgs, 'rol' | 'usuarioId'>>;
  crearPedido?: Resolver<ResolversTypes['Pedido'], ParentType, ContextType, RequireFields<MutationCrearPedidoArgs, 'input'>>;
  crearResena?: Resolver<ResolversTypes['Resena'], ParentType, ContextType, RequireFields<MutationCrearResenaArgs, 'puntaje' | 'texto'>>;
  login?: Resolver<ResolversTypes['Usuario'], ParentType, ContextType, RequireFields<MutationLoginArgs, 'contrasena' | 'usuario'>>;
  logout?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  probarConexion?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationProbarConexionArgs, 'host'>>;
  resetear?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  sembrar?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
}>;

export type PedidoResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Pedido'] = ResolversParentTypes['Pedido']> = ResolversObject<{
  creadoEn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  estado?: Resolver<ResolversTypes['EstadoPedido'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  items?: Resolver<Array<ResolversTypes['ItemPedido']>, ParentType, ContextType>;
  mesa?: Resolver<Maybe<ResolversTypes['Mesa']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
}>;

export type ProductoResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Producto'] = ResolversParentTypes['Producto']> = ResolversObject<{
  gramosCafe?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  nombre?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  precio?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  tamanio?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  tipo?: Resolver<ResolversTypes['TipoProducto'], ParentType, ContextType>;
  variedad?: Resolver<Maybe<ResolversTypes['Variedad']>, ParentType, ContextType>;
}>;

export type QueryResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = ResolversObject<{
  pedido?: Resolver<Maybe<ResolversTypes['Pedido']>, ParentType, ContextType, RequireFields<QueryPedidoArgs, 'id'>>;
  pedidos?: Resolver<Array<ResolversTypes['Pedido']>, ParentType, ContextType, RequireFields<QueryPedidosArgs, 'desplazamiento' | 'limite'>>;
  producto?: Resolver<Maybe<ResolversTypes['Producto']>, ParentType, ContextType, RequireFields<QueryProductoArgs, 'id'>>;
  productos?: Resolver<Array<ResolversTypes['Producto']>, ParentType, ContextType, RequireFields<QueryProductosArgs, 'desplazamiento' | 'limite'>>;
  reportePorOrigen?: Resolver<Array<ResolversTypes['ReporteOrigen']>, ParentType, ContextType, Partial<QueryReportePorOrigenArgs>>;
  resenas?: Resolver<Array<ResolversTypes['Resena']>, ParentType, ContextType, RequireFields<QueryResenasArgs, 'desplazamiento' | 'limite'>>;
  usuarios?: Resolver<Array<ResolversTypes['Usuario']>, ParentType, ContextType, RequireFields<QueryUsuariosArgs, 'desplazamiento' | 'limite'>>;
  yo?: Resolver<Maybe<ResolversTypes['Usuario']>, ParentType, ContextType>;
}>;

export type ReporteOrigenResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['ReporteOrigen'] = ResolversParentTypes['ReporteOrigen']> = ResolversObject<{
  facturado?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  origen?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  unidades?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
}>;

export type ResenaResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Resena'] = ResolversParentTypes['Resena']> = ResolversObject<{
  autor?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  creadaEn?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  puntaje?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  texto?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
}>;

export type RolResolvers = { ADMIN: 'admin', BARISTA: 'barista', CLIENTE: 'cliente', MOZO: 'mozo' };

export type TipoProductoResolvers = { EXPRESO: 'espresso', FILTRADO: 'filtrado', PASTELERIA: 'pasteleria' };

export type UsuarioResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Usuario'] = ResolversParentTypes['Usuario']> = ResolversObject<{
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  rol?: Resolver<ResolversTypes['Rol'], ParentType, ContextType>;
  usuario?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
}>;

export type VariedadResolvers<ContextType = Contexto, ParentType extends ResolversParentTypes['Variedad'] = ResolversParentTypes['Variedad']> = ResolversObject<{
  descripcion?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  nombre?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
}>;

export type Resolvers<ContextType = Contexto> = ResolversObject<{
  EstadoPedido?: EstadoPedidoResolvers;
  ItemPedido?: ItemPedidoResolvers<ContextType>;
  Mesa?: MesaResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Pedido?: PedidoResolvers<ContextType>;
  Producto?: ProductoResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  ReporteOrigen?: ReporteOrigenResolvers<ContextType>;
  Resena?: ResenaResolvers<ContextType>;
  Rol?: RolResolvers;
  TipoProducto?: TipoProductoResolvers;
  Usuario?: UsuarioResolvers<ContextType>;
  Variedad?: VariedadResolvers<ContextType>;
}>;

