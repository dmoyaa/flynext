import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createReservationFixture } from './reservation-fixture';

async function logIn(page: Page, username: string, password: string) {
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

test('busca, bloquea y confirma un asiento que el segundo cliente ve en vivo', async ({ browser, baseURL }) => {
  const fixture = await createReservationFixture();
  try {
    const buyerContext = await browser.newContext({ baseURL });
    const observerContext = await browser.newContext({ baseURL });
    try {
      const buyer = await buyerContext.newPage();
      const observer = await observerContext.newPage();
      const flightPath = `/flights/${fixture.flight.id}`;
      await buyer.goto('/');
      await buyer.getByLabel('Origen').selectOption('BOG');
      await buyer.getByLabel('Destino').selectOption('MDE');
      await buyer.getByLabel('Fecha de salida').fill(fixture.date);
      await buyer.getByRole('button', { name: 'Buscar', exact: true }).click();
      const result = buyer.getByRole('listitem').filter({
        has: buyer.getByText(fixture.flight.flightNumber, { exact: true }),
      });
      await result.getByRole('link', { name: /Ver asientos/ }).click();
      await expect(buyer).toHaveURL(new RegExp(`${flightPath}$`));

      await buyer.getByRole('button', { name: 'Asiento 1A, disponible', exact: true }).click();
      await buyer.getByRole('dialog').getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
      await logIn(buyer, fixture.users[0].username, fixture.password);
      await expect(buyer).toHaveURL(new RegExp(`${flightPath}$`));

      await observer.goto(`/login?returnUrl=${encodeURIComponent(flightPath)}`);
      await logIn(observer, fixture.users[1].username, fixture.password);
      await expect(observer).toHaveURL(new RegExp(`${flightPath}$`));
      await expect(observer.getByRole('button', { name: 'Asiento 1A, disponible', exact: true })).toBeEnabled();
      let observerNavigations = 0;
      observer.on('framenavigated', frame => { if (frame === observer.mainFrame()) observerNavigations++; });

      await buyer.getByRole('button', { name: 'Asiento 1A, disponible', exact: true }).click();
      await expect(buyer.getByRole('button', { name: /Asiento 1A, en tu selección/ })).toBeVisible();
      await expect(observer.getByRole('button', { name: 'Asiento 1A, bloqueado por otro cliente', exact: true })).toBeDisabled();
      const timer = buyer.getByRole('timer');
      await expect(timer).toHaveText(/^\d+:\d{2}$/);
      const toSeconds = (text: string) => { const [m, s] = text.split(':').map(Number); return m * 60 + s; };
      const first = toSeconds(await timer.innerText());
      await expect.poll(async () => toSeconds(await timer.innerText()), { timeout: 5000 }).toBeLessThan(first);
      await buyer.getByRole('link', { name: 'Continuar al pago' }).click();
      await expect(buyer.getByRole('timer')).toHaveText(/^\d+:\d{2}$/);
      await buyer.getByLabel('Pasajero · 1A').fill('Pasajero de prueba');
      await buyer.getByLabel('Número de tarjeta').fill('4111 1111 1111 1111');
      const expiryYear = String((new Date().getUTCFullYear() + 2) % 100).padStart(2, '0');
      await buyer.getByLabel('Vencimiento').pressSequentially(`12${expiryYear}`);
      await expect(buyer.getByLabel('Vencimiento')).toHaveValue(`12/${expiryYear}`);
      await buyer.getByLabel('CVV').fill('123');
      await buyer.getByLabel('Titular').fill('Titular de prueba');

      const confirmation = buyer.waitForResponse(response =>
        response.request().method() === 'POST' && response.url().endsWith('/confirm'));
      await buyer.getByRole('button', { name: /Confirmar y pagar/ }).click();
      const response = await confirmation;
      expect(response.status()).toBe(201);
      const { code } = await response.json() as { code: string };
      await expect(buyer).toHaveURL(new RegExp(`/bookings/${code}$`));
      await expect(buyer.getByRole('heading', { name: 'Reserva confirmada' })).toBeFocused();
      await expect(buyer.getByText(code, { exact: true })).toBeVisible();
      await expect(buyer.getByRole('table')).toContainText('Pasajero de prueba');
      await expect(observer.getByRole('button', { name: 'Asiento 1A, ocupado', exact: true })).toBeDisabled();
      expect(observerNavigations).toBe(0);
    } finally {
      await Promise.all([buyerContext.close(), observerContext.close()]);
    }
  } finally {
    await fixture.close();
  }
});
