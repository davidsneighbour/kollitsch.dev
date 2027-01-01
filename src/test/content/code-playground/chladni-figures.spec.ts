import { expect, test } from '@playwright/test';

const POST = '/blog/2027/interactive-chladni-figures/';
const SECTION = '#playground-interactive-chladni-figures-chladni';

for (const width of [375, 1440]) {
  test(`the preview shows the full figure without scrolling at ${width}px`, {
    tag: '@details',
  }, async ({ page }) => {
    await page.setViewportSize({ height: 900, width });
    await page.goto(POST);
    const section = page.locator(SECTION);
    await section.scrollIntoViewIfNeeded();
    const overflow = (): Promise<number> =>
      section
        .frameLocator('iframe')
        .locator('html')
        .evaluate((root) => root.scrollHeight - root.clientHeight);

    await expect(section.getByRole('button', { name: 'Copy link' })).toBeEnabled();
    await expect.poll(overflow).toBe(0);

    await section.getByRole('button', { name: 'Edit code' }).click();
    await expect(section.getByRole('separator')).toBeVisible({
      visible: width >= 768,
    });
    await expect.poll(overflow).toBe(0);
  });
}

test('the mode links in the text set the controls and scroll to the figure', async ({
  page,
}) => {
  await page.goto(POST);
  const section = page.locator(SECTION);
  const mode = (name: string) => section.getByRole('slider', { name });

  for (const [n, m] of [
    ['3', '5'],
    ['1', '4'],
    ['4', '7'],
  ] as const) {
    await page.getByRole('link', { exact: true, name: `${n} and ${m}` }).click();
    await expect(mode('Mode n')).toHaveValue(n);
    await expect(mode('Mode m')).toHaveValue(m);
    await expect(section.locator('iframe')).toBeInViewport({ ratio: 0.9 });
  }
});

test('a mode link works while the page still coasts after a wheel scroll', async ({
  page,
}) => {
  await page.goto(POST);
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByRole('button', { name: 'Copy link' })).toBeEnabled();

  const link = page.getByRole('link', { exact: true, name: '1 and 2' });
  await link.evaluate((element) =>
    element.scrollIntoView({ behavior: 'instant', block: 'center' }),
  );
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, 120);
  // Lenis marks the page while it coasts. Click before it stops.
  await expect(page.locator('html')).toHaveClass(/lenis-scrolling/);
  await link.evaluate((element: HTMLElement) => element.click());

  await expect(section.getByRole('slider', { name: 'Mode m' })).toHaveValue('2');
  await expect(section.locator('iframe')).toBeInViewport({ ratio: 0.9 });
});
