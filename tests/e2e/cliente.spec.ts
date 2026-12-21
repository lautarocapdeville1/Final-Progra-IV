import { expect, test } from '@playwright/test';

import { pedidoPorId, reiniciarBase } from './api';

test.beforeEach(async ({ request }) => {
  await reiniciarBase(request);
});

test('un cliente arma y envía un pedido', async ({ page }) => {
  await page.goto('/');

  const tarjeta = (nombre: string) => page.locator('#productos-grid article').filter({ hasText: nombre });
  await tarjeta('Espresso Mediano Colombia').getByRole('button', { name: 'Agregar' }).click();
  await tarjeta('Muffin de chocolate').getByRole('button', { name: 'Agregar' }).click();

  const espresso = page.locator('#carrito .cart-item').filter({ hasText: 'Espresso Mediano Colombia' });
  await espresso.getByRole('button', { name: '+' }).click();
  await expect(page.locator('#resumen-total')).toContainText('17.220');

  await page.locator('#pedido-mesa').fill('4');
  await page.locator('#pedido-cliente').fill('Ana');
  await page.getByRole('button', { name: 'Enviar pedido a la barra' }).click();

  const confirmacion = page.locator('#pedido-feedback');
  await expect(confirmacion).toContainText(/Pedido #\d+ recibido/);
  await expect(confirmacion).toContainText('17.220');
  await expect(page.locator('#carrito')).toContainText('El carrito está vacío.');

  const id = (await confirmacion.innerText()).match(/#(\d+)/)?.[1] ?? '';
  const pedido = await pedidoPorId(page.request, id);
  expect(pedido.estado).toBe('PENDIENTE');
  expect(pedido.total).toBe(17220);
  expect(pedido.mesa).toEqual({ numero: 4 });
  expect(pedido.items).toEqual([
    { cantidad: 2, producto: { nombre: 'Espresso Mediano Colombia' } },
    { cantidad: 1, producto: { nombre: 'Muffin de chocolate' } },
  ]);
});
