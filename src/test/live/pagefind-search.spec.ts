import { expect, test } from '@playwright/test';

// Pagefind's index is only built during `astro build` (see pagefindIntegration in
// build-hooks.ts), so this must run as a live test against a built/deployed site,
// not the local dev server.
test('site search returns results and keeps the query in the URL', async ({ page }) => {
  await page.goto('/find/');

  const searchInput = page.locator('[data-search-input]');
  await expect(searchInput).toBeVisible();

  await searchInput.fill('astro');

  const results = page.locator('[data-search-results] > li');
  await expect(results.first()).toBeVisible({ timeout: 10_000 });
  expect(await results.count()).toBeGreaterThan(0);
  await expect(page).toHaveURL(/\/find\/\?q=astro$/);

  // Only posts and chosen pages are in the index, no tag or list pages.
  const links = results.locator('h2 a');
  for (const link of await links.all()) {
    expect(await link.getAttribute('href')).not.toMatch(/^\/tags\/|^\/blog\/drafts\//);
  }
});
