import { expect, test } from '@playwright/test';

import { crearPedidoDeEjemplo, iniciarSesion, pedidoPorId, reiniciarBase } from './api';

test.beforeEach(async ({ request }) => {
  await reiniciarBase(request);
});

test('la barista ve el pedido en la cola y lo pasa a LISTO', async ({ page, request }) => {
  const id = await crearPedidoDeEjemplo(request);

  await iniciarSesion(page.request, 'barista', 'cafe123');
  await page.goto('/barra.html');

  const tarjeta = page.locator(`[data-pedido-id="${id}"]`);
  await expect(tarjeta).toContainText('Mesa 4');
  await expect(tarjeta).toContainText('Espresso Mediano Colombia');
  await expect(tarjeta).toContainText('Muffin de chocolate');

  await tarjeta.getByRole('button', { name: /preparar/i }).click();
  await expect.poll(async () => (await pedidoPorId(request, id)).estado).toBe('EN_PREPARACION');

  await tarjeta.getByRole('button', { name: /listo/i }).click();
  await expect.poll(async () => (await pedidoPorId(request, id)).estado).toBe('LISTO');

  // La cola sólo muestra PENDIENTE y EN_PREPARACION.
  await expect(tarjeta).toHaveCount(0);
});
