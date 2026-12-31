import { expect, type Page, test } from '@playwright/test';
import { navigateClientSide } from './support/navigation.ts';

// The contact form posts to the Cloudflare Worker endpoint backed by the Resend REST API
// (src/worker.ts). Actually submitting would send a real
// email, so this uses the dev-only `?scenario=` responses in
// ContentPageConnect.astro. They replace only the network request: validation,
// messages, and focus run the same code as in production.
async function submitContactForm(page: Page, scenario: string, message = 'Hello there.') {
  await page.goto(`/connect/?scenario=${scenario}`);
  await page.getByLabel('First name').fill('Ada');
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('ada@example.com');
  await page.getByLabel('Message').fill(message);
  await page.getByRole('button', { name: 'Send message' }).click();
}

const sent = (page: Page) => page.locator('[data-contact-sent]');
const failure = (page: Page) => page.locator('[data-contact-failure]');
const invalidFields = (page: Page) => page.locator('#contact-form [aria-invalid="true"]');

test.describe('Contact form submission states', () => {
  test('success replaces the form with a focused confirmation', async ({ page }) => {
    await submitContactForm(page, 'success');

    await expect(sent(page)).toContainText('Thank you, Ada.');
    await expect(sent(page)).toContainText('reply to ada@example.com');
    await expect(sent(page)).toBeFocused();
    await expect(page.locator('#contact-form')).toBeHidden();
  });

  test('the confirmation is on screen after a long message on a phone', async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await submitContactForm(page, 'success', 'A long message. '.repeat(90));

    await expect(sent(page).getByRole('heading')).toBeInViewport();
  });

  test('a long unbroken name does not widen the page on a phone', async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto('/connect/');
    await page.getByLabel('First name').fill('A'.repeat(60));
    await page.locator('#email').fill('ada@example.com');
    await page.getByLabel('Message').fill('Hello there.');
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(sent(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('a delivery failure links to another channel', async ({ page }) => {
    await submitContactForm(page, 'server-500');

    await expect(
      failure(page).getByRole('link', { name: 'message me on WhatsApp' }),
    ).toHaveAttribute('href', /^https:\/\/wa\.me\//);
  });

  test('a stalled connection ends with a message and a usable button', async ({ page }) => {
    await page.clock.install();
    await submitContactForm(page, 'stalled');
    await expect(page.getByRole('button', { name: 'Sending...' })).toBeVisible();

    await page.clock.fastForward(21_000);
    await expect(failure(page)).toContainText('The connection failed');
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();
    await expect(page.getByLabel('Message')).toHaveValue('Hello there.');
  });

  test('without JavaScript, only the other channel is offered', async ({ browser }) => {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/connect/');

    await expect(page.locator('#contact-form')).toBeHidden();
    // Text matchers on a parent skip <noscript>, so check the link itself.
    const link = page.locator('[data-contact] noscript a');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\//);
    await context.close();
  });

  test('another message can be written after the confirmation', async ({ page }) => {
    await submitContactForm(page, 'success');
    await page.getByRole('button', { name: 'Write another message' }).click();

    // Only the message is cleared, so that a wrong address is easy to correct.
    await expect(page.locator('#email')).toBeFocused();
    await expect(page.locator('#email')).toHaveValue('ada@example.com');
    await expect(page.getByLabel('First name')).toHaveValue('Ada');
    await expect(page.getByLabel('Message')).toHaveValue('');
  });

  test('an empty form shows all errors and focuses the first field', async ({ page }) => {
    await page.goto('/connect/');
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(invalidFields(page)).toHaveCount(3);
    await expect(page.getByLabel('First name')).toBeFocused();
    // The sticky header must not cover the field or its label.
    // Poll, because the page scrolls smoothly to the field.
    const label = page.locator('label[for="first-name"]');
    await expect.poll(async () => (await label.boundingBox())?.y).toBeGreaterThan(100);

    await page.getByLabel('First name').fill('Ada');
    await expect(invalidFields(page)).toHaveCount(2);
  });

  test('a field error from the server marks only that field', async ({ page }) => {
    await submitContactForm(page, 'email-missing');

    await expect(page.locator('#email-error')).toHaveText('Email is required.');
    await expect(invalidFields(page)).toHaveCount(1);
    await expect(page.locator('#email')).toBeFocused();
  });

  for (const [scenario, text] of [
    ['server-500', 'Your message could not be sent.'],
    ['network', 'The connection failed'],
  ] as const) {
    test(`${scenario} shows one message, marks no field, and keeps the text`, async ({ page }) => {
      await submitContactForm(page, scenario);

      await expect(failure(page)).toContainText(text);
      await expect(failure(page)).toBeInViewport();
      await expect(page.getByRole('button', { name: 'Send message' })).toBeInViewport();
      await expect(invalidFields(page)).toHaveCount(0);
      await expect(page.getByLabel('Message')).toHaveValue('Hello there.');
    });
  }

  test('the text survives a visit to the privacy policy, until it is sent', async ({ page }) => {
    await page.goto('/connect/');
    await page.getByLabel('Message').fill('A long thought.');
    await navigateClientSide(page, () =>
      page.locator('a[href="/privacy-policy/#32-contact-form"]').click(),
    );
    await expect(page).toHaveURL(/privacy-policy/);
    await navigateClientSide(page, () => page.goBack());
    await expect(page.getByLabel('Message')).toHaveValue('A long thought.');

    await page.getByLabel('First name').fill('Ada');
    await page.locator('#email').fill('ada@example.com');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(sent(page)).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Message')).toHaveValue('');
  });

  test('the form still works after client-side navigation away and back', async ({ page }) => {
    await page.goto('/connect/');
    await navigateClientSide(page, () =>
      page.locator('a[href="/privacy-policy/#32-contact-form"]').click(),
    );
    await expect(page).toHaveURL(/privacy-policy/);
    await navigateClientSide(page, () => page.goBack());
    await expect(page).toHaveURL(/connect/);
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(invalidFields(page)).toHaveCount(3);
  });
});
