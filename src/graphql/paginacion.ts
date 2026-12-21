import { esquemaPaginacion, validar } from './validacion';

export interface ArgumentosPaginacion {
  limite?: number | null;
  desplazamiento?: number | null;
}


export function paginar<T>(lista: T[], argumentos: ArgumentosPaginacion): T[] {
  const { limite, desplazamiento } = validar(esquemaPaginacion, {
    limite: argumentos.limite ?? 20,
    desplazamiento: argumentos.desplazamiento ?? 0,
  });
  return lista.slice(desplazamiento, desplazamiento + limite);
}