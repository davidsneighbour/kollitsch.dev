import { expect, test } from '@playwright/test';

const POST = '/blog/2026/sliding-tab-navigation/';
const SELECTOR = '[data-playground-example="tab-nav"]';

test('navigation controls update the preview and reset restores all defaults', { tag: '@details' }, async ({
  page,
}) => {
  await page.goto(POST);
  const section = page.locator(SELECTOR);
  await section.scrollIntoViewIfNeeded();
  await expect(
    section.getByRole('button', { name: 'Copy link' }),
  ).toBeEnabled();
  const frame = section.frameLocator('iframe');
  await expect(
    frame.getByRole('button', { name: 'Home', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  await section
    .getByRole('slider', { name: 'Motion duration', exact: true })
    .fill('900');
  await section
    .getByRole('slider', { name: 'Tab width', exact: true })
    .fill('90');
  await section
    .getByRole('slider', { name: 'Tab rise', exact: true })
    .fill('50');
  await section.getByLabel('Profile panel hex value').fill('#112233');
  await expect(frame.locator('.navbar')).toHaveCSS('--tab-width', '90px');
  await expect(frame.locator('.navbar')).toHaveCSS('--tab-rise', '50px');
  await expect(frame.locator('.demo')).toHaveCSS('--move-duration', '900ms');
  await expect(
    frame.getByRole('button', { name: 'Profile', exact: true }),
  ).toHaveAttribute('data-colour', '#112233');
  // A click just after the page has scrolled does not reach the preview frame,
  // so click until it does.
  await expect(async () => {
    await frame.getByRole('button', { name: 'Profile', exact: true }).click();
    await expect(frame.locator('.demo')).toHaveCSS(
      '--panel-color',
      '#112233',
      { timeout: 500 },
    );
  }).toPass();

  await section.getByRole('button', { name: 'Reset all' }).click();
  await section.getByRole('button', { name: 'Reset settings' }).click();
  await expect(
    section.getByRole('slider', { name: 'Motion duration', exact: true }),
  ).toHaveValue('560');
  await expect(
    section.getByRole('slider', { name: 'Tab width', exact: true }),
  ).toHaveValue('116');
  await expect(
    section.getByRole('slider', { name: 'Tab rise', exact: true }),
  ).toHaveValue('42');
  await expect(section.getByLabel('Profile panel hex value')).toHaveValue(
    '#c88bd0',
  );
  await expect(
    frame.getByRole('button', { name: 'Home', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(new RegExp(`${POST}$`));
});

test('the narrow preview shows the bar without horizontal overflow', { tag: '@details' }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(POST);
  const section = page.locator(SELECTOR);
  await section.scrollIntoViewIfNeeded();
  await expect(
    section.getByRole('button', { name: 'Copy link' }),
  ).toBeEnabled();
  const frame = section.frameLocator('iframe');
  await expect(
    frame.getByRole('button', { name: 'Home', exact: true }),
  ).toBeInViewport();
  await expect(
    frame.getByRole('button', { name: 'Profile', exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    await frame
      .locator('html')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
});
