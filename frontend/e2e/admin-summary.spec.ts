import { expect, test } from '@playwright/test';
import { createReservationFixture } from './reservation-fixture';

test('el resumen por estado del administrador sigue la búsqueda y cambia en vivo (D-69)', async ({ page }) => {
  const fixture = await createReservationFixture(['CLIENT', 'ADMIN']);
  try {
    await page.goto(`/login?returnUrl=${encodeURIComponent('/admin')}`);
    await page.getByLabel('Usuario').fill(fixture.users[1].username);
    await page.getByLabel('Contraseña').fill(fixture.password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);

    const summary = page.getByRole('region', { name: 'Resumen de vuelos por estado' });
    const count = (label: string) => summary.getByRole('listitem').filter({ hasText: label }).locator('strong');
    await expect(summary.getByText('Todos los vuelos, incluidos los que ya salieron.')).toBeVisible();
    await expect(count('Programado')).toHaveText(/^\d+$/);

    await page.getByLabel('Origen').selectOption('BOG');
    await page.getByLabel('Destino').selectOption('MDE');
    await page.getByLabel('Fecha de salida').fill(fixture.date);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await summary.getByLabel('Según la búsqueda').check();
    await expect(summary.getByText(/^Vuelos de BOG a MDE del /)).toBeVisible();
    await expect(count('Retrasado')).toHaveText(/^\d+$/);
    const delayed = Number(await count('Retrasado').innerText());

    await page.getByLabel(`Estado de ${fixture.flight.flightNumber}`).selectOption('DELAYED');
    await page.getByRole('button', { name: `Aplicar estado a ${fixture.flight.flightNumber}` }).click();
    await expect(count('Retrasado')).toHaveText(String(delayed + 1));
  } finally {
    await fixture.close();
  }
});
