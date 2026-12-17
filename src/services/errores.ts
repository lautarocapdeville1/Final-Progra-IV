export type TipoErrorDeNegocio = 'entrada' | 'no-encontrado';

export class ErrorDeNegocio extends Error {
  readonly tipo: TipoErrorDeNegocio;
  readonly status: number;

  constructor(tipo: TipoErrorDeNegocio, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDeNegocio';
    this.tipo = tipo;
    this.status = tipo === 'entrada' ? 400 : 404;
  }
}
