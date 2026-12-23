import { expect, type Page, test } from '@playwright/test';

/**
 * Site owner decision, 23 December 2026 (issue #2311): on phones, the header
 * search ALWAYS shows the link to all results. See DESIGN.md. Do not remove or
 * weaken these tests without a new decision of the site owner.
 */

/** Replaces the index, which exists only after a build. */
async function mockIndex(page: Page, resultCount: number) {
  await page.route(/matomo|analytics/i, (route) => route.abort());
  await page.route('**/pagefind/pagefind-entry.json', (route) =>
    route.fulfill({ json: {} }),
  );
  await page.route(/\/pagefind\/pagefind\.js/, (route) =>
    route.fulfill({
      body: `
        export const init = async () => {};
        export const search = async () => ({
          results: Array.from({ length: ${resultCount} }, (_, id) => ({
            id: String(id),
            data: async () => ({
              content: 'Astro post with a long title number ' + id,
              locations: [0],
              meta: { title: 'Astro post with a long title number ' + id },
              url: '/about/?result=' + id,
            }),
          })),
        });`,
      contentType: 'text/javascript',
    }),
  );
}

async function openSearch(page: Page, query: string) {
  await page.goto('/privacy-policy/');
  // Development tools cover the bottom of a small screen.
  await page.addStyleTag({
    content: 'astro-dev-toolbar, #dev-bar { display: none !important; }',
  });
  await page.locator('[data-nav-search-toggle]').click();
  await page.locator('[data-header-search] input').fill(query);
}

async function expectLinkInView(page: Page, query: string) {
  const link = page.locator('[data-header-search-all]');
  await expect(link).toHaveText(`All results for "${query}"`);
  await expect(link).toBeInViewport({ ratio: 1 });
  await expect(link).toHaveAttribute(
    'href',
    new RegExp(`/find/\\?q=${query}$`),
  );
  const box = await link.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

const phones = {
  'a phone': { height: 844, width: 390 },
  'a phone with an open keyboard': { height: 430, width: 390 },
  'a small phone': { height: 568, width: 320 },
};

for (const [name, viewport] of Object.entries(phones)) {
  test.describe(`header search on ${name}`, () => {
    test.use({ hasTouch: true, isMobile: true, viewport });

    test('shows the link to all results below many results', async ({
      page,
    }) => {
      await mockIndex(page, 30);
      await openSearch(page, 'astro');
      const options = page.locator('[data-header-search] [role="option"]');
      await expect(options).toHaveCount(7);
      await expectLinkInView(page, 'astro');

      // It stays while the list scrolls.
      await page
        .locator('[data-header-search-list]')
        .evaluate((list) => list.scrollTo(0, list.scrollHeight));
      await expect(options.last()).toBeInViewport();
      await expectLinkInView(page, 'astro');

      await page.locator('[data-header-search-all]').tap();
      await expect(page).toHaveURL(/\/find\/\?q=astro$/);
    });

    test('shows the link without results', async ({ page }) => {
      await mockIndex(page, 0);
      await openSearch(page, 'xqzvk');
      await expect(page.locator('[data-header-search-status]')).toHaveText(
        'No results for "xqzvk".',
      );
      await expectLinkInView(page, 'xqzvk');
    });

    test('shows the link when the index cannot be loaded', async ({ page }) => {
      await mockIndex(page, 0);
      await page.route(/\/pagefind\/pagefind\.js/, (route) => route.abort());
      await openSearch(page, 'astro');
      await expect(page.locator('[data-header-search-status]')).toContainText(
        'could not be loaded',
      );
      await expectLinkInView(page, 'astro');
    });
  });
}

test('Enter opens all results, or the result chosen with the arrow keys', async ({
  page,
}) => {
  await mockIndex(page, 3);
  await openSearch(page, 'astro');
  const options = page.locator('[data-header-search] [role="option"]');
  await expect(options).toHaveCount(3);
  await expect(options.first()).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/find\/\?q=astro$/);

  await openSearch(page, 'astro');
  await expect(options).toHaveCount(3);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/about\/\?result=1$/);
});
