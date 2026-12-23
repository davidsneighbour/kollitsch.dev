import { expect, type Page, test } from '@playwright/test';

/**
 * Issue #2312: a tap anywhere on a post card opens the post. Invisible photo
 * credits must never open another website. See "Post cards with one link" in
 * documentation/established-features.md.
 */
async function open(page: Page, path: string) {
  await page.route(/matomo|analytics/i, (route) => route.abort());
  await page.goto(path);
  // Development tools cover the bottom of a small screen.
  await page.addStyleTag({
    content: 'astro-dev-toolbar, #dev-bar { display: none !important; }',
  });
}

test.describe('Post cards on touch screens', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    viewport: { height: 844, width: 390 },
  });

  for (const path of ['/blog/', '/blog/2024/']) {
    test(`${path}: every point of a card belongs to its post link`, async ({
      page,
    }) => {
      await open(page, path);

      const misses = await page
        .locator('[data-post-preview-transition]')
        .evaluateAll((cards) =>
          cards.flatMap((card) => {
            card.scrollIntoView({ behavior: 'instant', block: 'center' });
            const link = card.querySelector('a');
            const box = card.getBoundingClientRect();
            return [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) =>
              [0.05, 0.25, 0.4, 0.45, 0.7, 0.95]
                .filter((y) => {
                  const hit = document.elementFromPoint(
                    box.left + box.width * x,
                    box.top + box.height * y,
                  );
                  return hit?.closest('a') !== link;
                })
                .map((y) => `${link?.getAttribute('href')} at ${x}/${y}`),
            );
          }),
        );
      expect(misses).toEqual([]);
    });
  }

  test('a tap on a cover opens the post', async ({ page }) => {
    await open(page, '/blog/2024/');
    const card = page
      .locator('[data-post-preview-transition]')
      .filter({ hasText: 'Video' })
      .first();
    const href = await card.locator('a').getAttribute('href');
    await card.locator('figure').scrollIntoViewIfNeeded();
    const box = (await card.locator('figure').boundingBox())!;
    await page.touchscreen.tap(box.x + 80, box.y + box.height - 20);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });
});

test('post cards have one link, a date, and no Markdown in image texts', async ({
  page,
}) => {
  await open(page, '/blog/');
  const cards = page.locator('[data-post-preview-transition]');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  await expect(cards.locator('a')).toHaveCount(count);
  for (const card of await cards.all()) {
    await expect(card.locator('time').first()).toBeVisible();
  }
  const alts = await page
    .locator('main img')
    .evaluateAll((images) => images.map((image) => image.getAttribute('alt')));
  expect(alts.filter((alt) => alt === null || alt.includes(']('))).toEqual([]);
});
