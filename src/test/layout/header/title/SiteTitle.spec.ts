import { test, expect } from '@playwright/test';
import { getMotionStyles } from '../../../support/motion.ts';

// These properties are declared unconditionally in CSS (they don't depend on
// scroll position), so they can be asserted right after load without having
// to actually scroll the header's `animation-timeline: view()` sequence.

test.describe('SiteTitle brand logo', { tag: '@details' }, () => {
  test('renders the combination mark as one accessible image', async ({
    page,
  }) => {
    await page.goto('/');

    const logo = page.locator('.site-title-hero svg.site-title-logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('role', 'img');
    await expect(logo).toHaveAttribute('aria-label', 'KOLLITSCH.dev');
    await expect(logo.locator('#iconmark')).toHaveCount(1);
    await expect(logo.locator('#wordmark')).toHaveCount(1);
  });
});

test.describe('SiteTitle scroll exit', { tag: '@details' }, () => {
  // The page has a scroll-padding-top, which `view()` counts as scrolled
  // distance unless its inset is 0px (issue #2313).
  for (const width of [390, 1440]) {
    for (const path of ['/', '/blog/']) {
      test(`shows the full logo at the top of ${path} at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ height: 900, width });
        await page.goto(path);

        const hero = page.locator('.site-title-hero');
        const opacity = () =>
          hero.evaluate((element) => Number(getComputedStyle(element).opacity));
        await expect.poll(opacity).toBe(1);

        await page.evaluate(() =>
          window.scrollTo({ behavior: 'instant', top: 600 }),
        );
        await expect.poll(opacity).toBeLessThan(0.1);
      });
    }
  }
});

test.describe('SiteTitle pointer hover', { tag: '@details' }, () => {
  test('keeps the logo layer above the header photo', async ({ page }) => {
    await page.goto('/');

    // The `wide` container is its own stacking context (`isolate z-0`), so
    // the wrapper itself must be lifted above `.site-title-hero::after`.
    const layer = await page
      .locator('.site-title-hero .site-title-layer')
      .evaluate((element) => {
        const styles = getComputedStyle(element);
        return { position: styles.position, zIndex: styles.zIndex };
      });
    const photo = await page
      .locator('.site-title-hero')
      .evaluate((element) => getComputedStyle(element, '::after').zIndex);

    expect(layer.position).toBe('relative');
    expect(Number(layer.zIndex)).toBeGreaterThan(Number(photo));
  });

  test('turns every logo colour role primary green', async ({ page }) => {
    await page.goto('/');

    const primary = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--color-primary-600)';
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });

    await page.locator('.site-title-link').hover();

    // One shape per colour role: foreground, muted, and primary.
    const logo = page.locator('.site-title-hero .site-title-logo');
    await expect
      .poll(() =>
        logo.evaluate((svg) =>
          [
            '#frame',
            '#surname',
            '#domain-extension',
            '#dot',
          ].map((selector) => {
            const styles = getComputedStyle(
              svg.querySelector(selector) as Element,
            );
            return selector === '#frame' ? styles.stroke : styles.fill;
          }),
        ),
      )
      .toEqual([primary, primary, primary, primary]);
  });

  test('blends the logo into the photo only while hovered', async ({
    page,
  }) => {
    await page.goto('/');

    const hero = page.locator('.site-title-hero');
    const read = () =>
      hero.evaluate((element) => ({
        blend: getComputedStyle(
          element.querySelector('.site-title-layer') as Element,
        ).mixBlendMode,
        isolation: getComputedStyle(element).isolation,
        opacity: getComputedStyle(
          element.querySelector('.site-title-link') as Element,
        ).opacity,
      }));

    expect(await read()).toEqual({
      blend: 'normal',
      isolation: 'isolate',
      opacity: '1',
    });

    await page.locator('.site-title-link').hover();

    // The logo stays as a faint imprint instead of fading out completely.
    await expect
      .poll(read)
      .toEqual({ blend: 'screen', isolation: 'isolate', opacity: '0.15' });
  });
});

test.describe('SiteTitle scroll-exit reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('disables the whole-header exit animation', async ({ page }) => {
    await page.goto('/');

    const styles = await getMotionStyles(page.locator('.site-title-hero'));
    expect(styles.animationName).toBe('none');
  });
});

test.describe('SiteTitle scroll-exit with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('drives the whole-header exit with a scroll-linked animation', async ({
    page,
  }) => {
    await page.goto('/');

    const styles = await getMotionStyles(page.locator('.site-title-hero'));
    expect(styles.animationName).toBe('site-title-exit');
  });
});
