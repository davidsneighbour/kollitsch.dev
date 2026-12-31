import { expect, type Locator, type Page, test } from '@playwright/test';
import { getMotionStyles, isEffectivelyInstant } from '../../support/motion.ts';

/**
 * Blog posts (and how many years/siblings exist) are real content, not
 * fixtures, so this navigates via the listing rather than hardcoding a
 * slug that could go stale as posts are added, edited, or removed.
 */
async function gotoFirstBlogPost(page: Page): Promise<void> {
  await page.goto('/blog/');
  await page.locator('.grid-entrance a.heading-link').first().click();
  await expect(page.locator('[data-breadcrumb-switcher]').first()).toBeVisible();
  await waitForInit(page.locator('[data-breadcrumb-switcher-toggle]').first());
}

const POST_LIST = (position: 'above' | 'below') =>
  `[data-breadcrumb-switcher-list="${position}"]`;

function postSwitcher(page: Page): Locator {
  // The year switcher is the first switcher, the post switcher the last.
  return page.locator('[data-breadcrumb-switcher]').last();
}

/**
 * Follows a link from the open post switcher, so the target is always a
 * sibling in the same year, whatever the current content is.
 */
async function gotoPostSibling(
  page: Page,
  pick: (count: number) => number,
): Promise<boolean> {
  const switcher = postSwitcher(page);
  const items = switcher.locator(
    `${POST_LIST('below')} [data-breadcrumb-switcher-item]`,
  );
  const count = await items.count();
  if (count === 0) return false;

  const href = await items.nth(pick(count)).getAttribute('href');
  if (!href) return false;
  await page.goto(href);
  await expect(postSwitcher(page)).toBeVisible();
  return true;
}

/**
 * Waits until the client script has bound its handlers to a toggle. A click
 * before that is lost, because the script runs on `astro:page-load`.
 */
async function waitForInit(toggle: Locator): Promise<void> {
  await expect(toggle).toHaveAttribute('data-breadcrumb-switcher-init', '');
}

async function openPostSwitcher(page: Page): Promise<void> {
  const toggle = postSwitcher(page).locator('[data-breadcrumb-switcher-toggle]');
  await waitForInit(toggle);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

interface ListGeometry {
  top: number;
  bottom: number;
  left: number;
  right: number;
  height: number;
  headerBottom: number;
  viewportWidth: number;
  viewportHeight: number;
}

async function getListGeometry(list: Locator): Promise<ListGeometry> {
  return list.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const header = document.getElementById('site-header');
    return {
      bottom: rect.bottom,
      headerBottom: Math.max(0, header?.getBoundingClientRect().bottom ?? 0),
      height: rect.height,
      left: rect.left,
      right: rect.right,
      top: rect.top,
      viewportHeight: window.innerHeight,
      viewportWidth: document.documentElement.clientWidth,
    };
  });
}

/** Asserts that an open list is fully visible: below the header, inside the viewport. */
async function expectListOnScreen(list: Locator): Promise<void> {
  await expect(list).toBeVisible();
  const box = await getListGeometry(list);
  expect(box.top).toBeGreaterThanOrEqual(box.headerBottom - 1);
  expect(box.bottom).toBeLessThanOrEqual(box.viewportHeight + 1);
  expect(box.left).toBeGreaterThanOrEqual(-1);
  expect(box.right).toBeLessThanOrEqual(box.viewportWidth + 1);
}

test.describe('Breadcrumb switcher interaction', () => {
  test('year switcher toggle opens and closes, updating aria-expanded', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);

    const toggle = page.locator('[data-breadcrumb-switcher-toggle]').first();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('Escape closes the open switcher and returns focus to its toggle', { tag: '@details' }, async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);

    const toggle = page.locator('[data-breadcrumb-switcher-toggle]').first();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });

  test('clicking outside the switcher closes it', { tag: '@details' }, async ({ page }) => {
    await gotoFirstBlogPost(page);

    const toggle = page.locator('[data-breadcrumb-switcher-toggle]').first();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    // Click the breadcrumb nav's own padding — outside the switcher wrapper,
    // but without risking a click on an unrelated link elsewhere on the page.
    await page
      .locator('nav[aria-label="Breadcrumb"]')
      .click({ position: { x: 2, y: 2 }, force: true });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('opening one switcher closes another that is already open', { tag: '@details' }, async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);

    const toggles = page.locator('[data-breadcrumb-switcher-toggle]');
    const count = await toggles.count();
    test.skip(count < 2, 'This post has only one switcher (no sibling posts in its year).');

    const [first, second] = [toggles.nth(0), toggles.nth(1)];
    await first.click();
    await expect(first).toHaveAttribute('aria-expanded', 'true');

    await second.click();
    await expect(second).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  test('ArrowDown/ArrowUp/Home/End move focus between sibling links', { tag: '@details' }, async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);

    const wrapper = page.locator('[data-breadcrumb-switcher]').first();
    const toggle = wrapper.locator('[data-breadcrumb-switcher-toggle]');
    const links = wrapper.locator('[data-breadcrumb-switcher-item]');

    const linkCount = await links.count();
    test.skip(linkCount === 0, 'No sibling items to navigate between.');

    // openSwitcher() focuses the trigger link itself on open (there is no
    // duplicate "active item" to focus, per the anchor-based design) — so
    // ArrowDown from there should move into the first sibling link. Wait for
    // the list to actually finish its visibility transition before sending
    // ArrowDown: focusing a link inside a still-`visibility:hidden` ancestor
    // silently no-ops, and the CSS transition needs a render frame to settle.
    await toggle.click();
    await expect(links.first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(links.first()).toBeFocused();

    await page.keyboard.press('End');
    await expect(links.last()).toBeFocused();

    await page.keyboard.press('Home');
    await expect(links.first()).toBeFocused();
  });
});

test.describe('Breadcrumb switcher reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('sibling list transitions collapse to near-instant and drop the translate', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);

    const list = page.locator('[data-breadcrumb-switcher-list]').first();
    const styles = await getMotionStyles(list);
    expect(isEffectivelyInstant(styles.transitionDuration)).toBe(true);
    expect(styles.transform).toBe('none');
  });
});

test.describe('Breadcrumb switcher with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('sibling list keeps its slide/fade transition', async ({ page }) => {
    await gotoFirstBlogPost(page);

    const list = page.locator('[data-breadcrumb-switcher-list]').first();
    const styles = await getMotionStyles(list);
    expect(isEffectivelyInstant(styles.transitionDuration)).toBe(false);
  });
});

test.describe('Breadcrumb switcher layout', { tag: '@details' }, () => {
  // Layout checks measure the final position, so skip the slide transition.
  test.use({ reducedMotion: 'reduce' });

  // 200 % browser zoom on a 1280 x 720 window gives the page a CSS viewport
  // of 640 x 360, so that size stands in for the zoomed desktop.
  const viewports = [
    { height: 640, name: 'narrow mobile', width: 320 },
    { height: 360, name: '200 % zoom of 1280 x 720', width: 640 },
    { height: 1024, name: 'tablet', width: 768 },
    { height: 900, name: 'wide desktop', width: 1440 },
  ];

  for (const viewport of viewports) {
    test(`both post lists stay below the header and inside the viewport (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoFirstBlogPost(page);
      const moved = await gotoPostSibling(page, (count) =>
        Math.floor(count / 2),
      );
      test.skip(!moved, 'The newest post has no older sibling in its year.');

      await openPostSwitcher(page);
      const switcher = postSwitcher(page);
      await expectListOnScreen(switcher.locator(POST_LIST('above')));
      await expectListOnScreen(switcher.locator(POST_LIST('below')));
    });

    test(`year list stays inside the viewport (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await gotoFirstBlogPost(page);

      const year = page.locator('[data-breadcrumb-switcher]').first();
      const toggle = year.locator('[data-breadcrumb-switcher-toggle]');
      await waitForInit(toggle);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      for (const list of await year
        .locator('[data-breadcrumb-switcher-list]')
        .all()) {
        await expectListOnScreen(list);
      }
    });
  }

  test('the upper list stays usable when the breadcrumb sits right under the sticky header', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);
    const moved = await gotoPostSibling(page, (count) => count - 1);
    test.skip(!moved, 'The newest post has no older sibling in its year.');

    // Scroll until the trigger touches the bottom of the sticky header, so
    // there is no room above it at all before the switcher opens.
    await postSwitcher(page).evaluate((el) => {
      const header = document.getElementById('site-header');
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      window.scrollBy({
        behavior: 'instant',
        top: el.getBoundingClientRect().top - headerBottom,
      });
    });

    await openPostSwitcher(page);
    const above = postSwitcher(page).locator(POST_LIST('above'));
    await expectListOnScreen(above);
    const box = await getListGeometry(above);
    const natural = await above.evaluate((el) => el.scrollHeight);
    expect(box.height).toBeGreaterThanOrEqual(Math.min(natural, 100));
  });

  test('the newest post of a year has only an older-posts list', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);
    // Open the newest post of the current year from the year archive's
    // perspective: the first item of the post list, or the current post.
    const switcher = postSwitcher(page);
    const newer = switcher.locator(
      `${POST_LIST('above')} [data-breadcrumb-switcher-item]`,
    );
    if ((await newer.count()) > 0) {
      const href = await newer.first().getAttribute('href');
      if (href) await page.goto(href);
    }

    const current = postSwitcher(page);
    await expect(current.locator(POST_LIST('above'))).toHaveCount(0);
    test.skip(
      (await current.locator(POST_LIST('below')).count()) === 0,
      'The year has only one post.',
    );
    await openPostSwitcher(page);
    await expectListOnScreen(current.locator(POST_LIST('below')));
  });

  test('the oldest post of a year has only a newer-posts list, scrolled to its nearest siblings', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);
    const moved = await gotoPostSibling(page, (count) => count - 1);
    test.skip(!moved, 'The newest post has no older sibling in its year.');

    const current = postSwitcher(page);
    await expect(current.locator(POST_LIST('below'))).toHaveCount(0);
    await openPostSwitcher(page);

    const above = current.locator(POST_LIST('above'));
    await expectListOnScreen(above);
    const scroll = await above.evaluate((el) => ({
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
      scrollTop: el.scrollTop,
    }));
    expect(scroll.scrollTop + scroll.clientHeight).toBeGreaterThanOrEqual(
      scroll.scrollHeight - 1,
    );
  });

  test('a very long title is limited to two lines and keeps its full text', async ({
    page,
  }) => {
    await page.setViewportSize({ height: 640, width: 320 });
    await gotoFirstBlogPost(page);

    const item = postSwitcher(page)
      .locator('[data-breadcrumb-switcher-item]')
      .first();
    test.skip((await item.count()) === 0, 'The post has no siblings.');

    const longTitle = Array.from(
      { length: 12 },
      () => 'A very long post title that keeps on going',
    ).join(' ');
    await item.evaluate((el, text) => {
      const label = el.querySelector('span');
      if (label) label.textContent = text;
    }, longTitle);

    await openPostSwitcher(page);
    const label = item.locator('span');
    await expect(label).toBeVisible();
    const metrics = await label.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        height: el.getBoundingClientRect().height,
        lineHeight: Number.parseFloat(style.lineHeight),
      };
    });
    expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight * 2 + 1);
    await expect(item).toHaveAttribute('title', /\S/);
  });

  test('a year with one post shows no post switcher toggle', async ({
    page,
  }) => {
    await gotoFirstBlogPost(page);
    const years = await page
      .locator('[data-breadcrumb-switcher]')
      .first()
      .locator('[data-breadcrumb-switcher-item]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute('href') ?? ''),
      );

    let singlePostHref: string | null = null;
    for (const yearHref of years) {
      await page.goto(yearHref);
      const posts = page.locator('.grid-entrance a.heading-link');
      if ((await posts.count()) === 1) {
        singlePostHref = await posts.first().getAttribute('href');
        break;
      }
    }
    test.skip(
      !singlePostHref,
      'No year has exactly one post; the unit tests cover this case.',
    );

    await page.goto(singlePostHref ?? '/');
    await expect(
      postSwitcher(page).locator('[data-breadcrumb-switcher-toggle]'),
    ).toHaveCount(0);
  });
});
