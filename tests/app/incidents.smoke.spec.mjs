// Real-app smoke tests for the incident pages: the list opens from its deep link,
// a row opens the form, and an invalid id shows "not found". Run with
// `pnpm run test:app` against `pnpm run dev` (see playwright.app.config.mjs).
// The write test creates a record on the instance, so it also needs APP_ALLOW_WRITES.
import {expect, test} from '@playwright/test';

const APP = '/aiux/dashboard-boilerplate';

test.skip(!process.env.APP_USER || !process.env.APP_PASSWORD, 'APP_USER and APP_PASSWORD are required');

test('the list shows incidents, and a row number opens the form for that record', async ({page}) => {
  await page.goto(`${APP}/incidents`);
  await expect(page.getByRole('heading', {name: 'Incidents', exact: true})).toBeVisible({timeout: 30_000});
  const firstNumber = page.getByRole('link', {name: /^INC\d+$/}).first();
  await expect(firstNumber).toBeVisible({timeout: 30_000});
  // One table only: a server-rendered list the client cannot hydrate stays behind, empty.
  await expect(page.locator('aiux-list-connected aiux-list')).toHaveCount(1);
  // New is a platform UI action: it is missing if the list does not load UI actions.
  await expect(page.getByRole('button', {name: 'New', exact: true})).toBeVisible();
  await firstNumber.click();
  await expect(page).toHaveURL(new RegExp(`${APP}/incidents/[0-9a-f]{32}$`));
  await expect(page.getByLabel('Short description').first()).toBeVisible({timeout: 30_000});
  // The header must be only as tall as its content, not stretched to push the form down.
  const header = await page.locator('aiux-record-header').boundingBox();
  expect(header.height).toBeLessThan(250);
  // The same form opened from its own URL is server-rendered first: no empty copy may stay behind.
  await page.reload();
  await expect(page.getByLabel('Short description').first()).toBeVisible({timeout: 30_000});
  await expect(page.getByText('No form data available')).toHaveCount(0);
});

test('an id that is not a record id shows "Incident not found"', async ({page}) => {
  await page.goto(`${APP}/incidents/abc`);
  await expect(page.getByRole('heading', {name: 'Incident not found', exact: true})).toBeVisible({timeout: 30_000});
});

test.describe('writes', () => {
  test.skip(!process.env.APP_ALLOW_WRITES, 'APP_ALLOW_WRITES is required: this test creates an incident');

  // A standard instance also requires Caller: fill it here if Submit is blocked.
  test('saving a new incident leaves the new-record URL', async ({page}) => {
    await page.goto(`${APP}/incidents/-1`);
    await page.getByLabel('Short description').first().fill('AIUX smoke test');
    await page.getByRole('button', {name: /^(Submit|Save)$/}).first().click();
    await expect(page).not.toHaveURL(/\/incidents\/-1$/, {timeout: 30_000});
  });
});
