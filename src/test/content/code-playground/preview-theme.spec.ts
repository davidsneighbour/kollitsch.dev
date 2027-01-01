import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const POSTS = [
  '/blog/2026/css-corner-icons/',
  '/blog/2026/non-italic-emojis-in-blockquotes/',
  '/blog/2026/pantone-is-not-a-hex-code/',
  '/blog/2026/sliding-tab-navigation/',
  '/blog/2027/interactive-chladni-figures/',
];

async function openPlayground(page: Page, path: string): Promise<Locator> {
  await page.goto(path);
  const section = page.locator('[data-playground-example]').first();
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByRole('button', { name: 'Copy link' })).toBeEnabled();
  return section;
}

const setTheme = (page: Page, theme: string): Promise<void> =>
  page.evaluate(
    (value) =>
      (
        window as unknown as {
          kdev: { theme: { setTheme: (name: string) => void } };
        }
      ).kdev.theme.setTheme(value),
    theme,
  );

/** The preview page has the same colour as the article page. */
async function expectThemedPreview(section: Locator, theme: string): Promise<void> {
  const root = section.frameLocator('iframe').locator('html');
  await expect(root).toHaveCSS('color-scheme', theme);
  const surface = await section
    .locator('iframe')
    .evaluate((frame) => getComputedStyle(frame.parentElement as Element).backgroundColor);
  await expect(root).toHaveCSS('background-color', surface);
  await expect(section.locator('iframe')).toBeVisible();
  // The page sends the font when the preview after hydration is ready.
  await expect
    .poll(() =>
      root.evaluate(() =>
        [...document.fonts].some(
          ({ family, status }) => /Exo 2/.test(family) && status === 'loaded',
        ),
      ),
    )
    .toBe(true);
}

for (const path of POSTS) {
  test(`the preview follows the theme switch and is not cut off: ${path}`, {
    tag: '@details',
  }, async ({ page }) => {
    // The system preference must not decide: it is the opposite of the theme.
    await page.emulateMedia({ colorScheme: 'light' });
    const section = await openPlayground(page, path);
    await setTheme(page, 'dark');
    await expectThemedPreview(section, 'dark');

    await page.emulateMedia({ colorScheme: 'dark' });
    await setTheme(page, 'light');
    await expectThemedPreview(section, 'light');

    for (const width of [390, 1440]) {
      await page.setViewportSize({ height: 900, width });
      // Browsers pause a preview outside the window, also its height reports.
      await section.locator('iframe').scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          section
            .frameLocator('iframe')
            .locator('html')
            .evaluate((root) =>
              Math.abs(root.getBoundingClientRect().height - window.innerHeight),
            ),
        )
        .toBeLessThanOrEqual(1);
    }
    await expect(section.getByText('The preview reported an error')).toHaveCount(0);
  });
}

test('a theme change keeps the state of the demo', async ({ page }) => {
  const section = await openPlayground(page, '/blog/2026/sliding-tab-navigation/');
  await setTheme(page, 'dark');
  await expectThemedPreview(section, 'dark');
  const explore = section
    .frameLocator('iframe')
    .getByRole('button', { exact: true, name: 'Explore' });
  await explore.click();
  await expect(explore).toHaveAttribute('aria-pressed', 'true');

  await setTheme(page, 'light');
  await expectThemedPreview(section, 'light');
  await expect(explore).toHaveAttribute('aria-pressed', 'true');
});
