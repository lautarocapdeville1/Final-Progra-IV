/**
 * Transiciones de estado del pedido (regla de negocio de F6).
 */
import { describe, expect, test } from 'vitest';

import { transicionValida } from '../../src/services/pedidos.service';
import type { EstadoPedido } from '../../src/tipos';

const ESTADOS: EstadoPedido[] = ['abierto', 'preparando', 'listo', 'entregado', 'cancelado'];

const VALIDAS = new Set(['abierto>preparando', 'preparando>listo', 'listo>entregado', 'abierto>cancelado']);

describe('transiciones de estado del pedido', () => {
  const combinaciones = ESTADOS.flatMap((desde) => ESTADOS.map((hasta) => [desde, hasta] as const));

  test.each(combinaciones)('%s → %s', (desde, hasta) => {
    expect(transicionValida(desde, hasta)).toBe(VALIDAS.has(`${desde}>${hasta}`));
  });

  test('ENTREGADO y CANCELADO son estados finales', () => {
    for (const hasta of ESTADOS) {
      expect(transicionValida('entregado', hasta)).toBe(false);
      expect(transicionValida('cancelado', hasta)).toBe(false);
    }
  });
});
