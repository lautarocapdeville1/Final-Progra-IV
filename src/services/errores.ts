/**
 * Errores de negocio de los servicios.
 *
 * Los servicios no conocen GraphQL ni HTTP: lanzan un ErrorDeNegocio con un
 * mensaje apto para el cliente. Cada capa lo traduce a su código
 * (BAD_USER_INPUT / NOT_FOUND en GraphQL, 400 / 404 en REST).
 */
export type TipoErrorDeNegocio = 'entrada' | 'no-encontrado';

export class ErrorDeNegocio extends Error {
  readonly tipo: TipoErrorDeNegocio;
  /** Código HTTP equivalente, para el manejador de errores de la API REST. */
  readonly status: number;

  constructor(tipo: TipoErrorDeNegocio, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDeNegocio';
    this.tipo = tipo;
    this.status = tipo === 'entrada' ? 400 : 404;
  }
}
