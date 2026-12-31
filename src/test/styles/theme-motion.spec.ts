import { test, expect } from '@playwright/test';
import {
  countViewTransitionAnimations,
  getMotionStyles,
} from '../support/motion.ts';

test.describe('Animated heading/hr rule reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('renders fully extended, without transitioning or attaching an observer', async ({
    page,
  }) => {
    await page.goto('/test/heading/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    const after = await getMotionStyles(heading, '::after');
    expect(after.transitionDuration).toBe('0s');
    // scaleX(1) - already fully drawn, no JS needed to extend it.
    expect(after.transform).toBe('matrix(1, 0, 0, 1, 0, 0)');

    // CSS already shows the line at full length; JS should have skipped
    // attaching the IntersectionObserver entirely, so the class marking a
    // real scroll-triggered reveal never gets added.
    await page.waitForTimeout(300);
    await expect(heading).not.toHaveClass(/rule-visible/);
  });
});

test.describe('Animated heading/hr rule with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('grows from a pre-drawn 40% to full length once observed', async ({
    page,
  }) => {
    await page.goto('/test/heading/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    const after = await getMotionStyles(heading, '::after');
    expect(after.transitionDuration).toBe('0.6s');

    // The IntersectionObserver fires for anything already on screen at
    // load, marking it revealed and growing the line to full length. Poll
    // until the transition has reached its resting value.
    await expect(heading).toHaveClass(/rule-visible/);
    await expect
      .poll(async () => (await getMotionStyles(heading, '::after')).transform)
      .toBe('matrix(1, 0, 0, 1, 0, 0)');
  });
});

test.describe('Animated heading/hr rule drawing', { tag: '@details' }, () => {
  test('draws the rule as a top border, not a background', async ({ page }) => {
    await page.goto('/test/heading/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    // A border width is rounded to whole device pixels the same way for
    // every element; a 2px background box is rounded edge by edge from its
    // fractional position and came out 1 or 2 device pixels thick at
    // display scaling or zoom other than 100%.
    const rule = await heading.evaluate((element) => {
      const styles = getComputedStyle(element, '::after');
      return {
        backgroundImage: styles.backgroundImage,
        backgroundColor: styles.backgroundColor,
        borderTopStyle: styles.borderTopStyle,
        borderTopWidth: styles.borderTopWidth,
      };
    });
    expect(rule.borderTopStyle).toBe('solid');
    expect(rule.borderTopWidth).toBe('2px');
    expect(rule.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(rule.backgroundImage).toBe('none');
  });
});

test.describe('Blog listing grid entrance reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('listing cards render without the staggered entrance animation', async ({
    page,
  }) => {
    await page.goto('/blog/');

    const item = page.locator('.grid-entrance > *').first();
    await expect(item).toBeVisible();

    const styles = await getMotionStyles(item);
    expect(styles.animationName).toBe('none');
    expect(styles.opacity).toBe('1');
    expect(styles.transform).toBe('none');
  });
});

test.describe('Blog listing grid entrance with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('listing cards animate in with a staggered entrance', async ({
    page,
  }) => {
    await page.goto('/blog/');

    const item = page.locator('.grid-entrance > *').first();
    await expect(item).toBeVisible();

    const styles = await getMotionStyles(item);
    expect(styles.animationName).toBe('grid-entrance-item');
  });
});

test.describe('404 page entrance reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('renders without the fade-in-scale entrance', async ({ page }) => {
    const response = await page.goto(
      '/this-page-does-not-exist-reduced-motion-test/',
    );
    expect(response?.status()).toBe(404);

    const heading = page.getByRole('heading', { name: 'Page not found' });
    await expect(heading).toBeVisible();

    // The entrance runs on the children of `main`; the heading is inside one.
    const styles = await getMotionStyles(
      page.locator('main > section').filter({ has: heading }),
    );
    expect(styles.animationName).toBe('none');
  });
});

test.describe('404 page entrance with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('fades and scales each child in on load', async ({ page }) => {
    const response = await page.goto(
      '/this-page-does-not-exist-reduced-motion-test/',
    );
    expect(response?.status()).toBe(404);

    const heading = page.getByRole('heading', { name: 'Page not found' });
    await expect(heading).toBeVisible();

    // The entrance runs on the children of `main`; the heading is inside one.
    const styles = await getMotionStyles(
      page.locator('main > section').filter({ has: heading }),
    );
    expect(styles.animationName).toBe('fade-in-scale');
  });
});

test.describe('View transition pseudo-element catch-all', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('excludes post preview cards from named view transitions', async ({
    page,
  }) => {
    await page.goto('/blog/');

    const card = page.locator('[data-post-preview-transition]').first();
    await expect(card).toBeVisible();

    const name = await card.evaluate(
      (element) => getComputedStyle(element).viewTransitionName,
    );
    expect(name).toBe('none');
  });

  test('resolves an ad-hoc view transition with no pseudo-element animation', async ({
    page,
  }) => {
    await page.goto('/');

    // The sitewide catch-all forces `animation: none !important` on every
    // ::view-transition-*(*) pseudo-element.
    expect(await countViewTransitionAnimations(page)).toBe(0);
  });
});

test.describe('View transition pseudo-element catch-all with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('names post preview cards for a shared-element transition', async ({
    page,
  }) => {
    await page.goto('/blog/');

    const card = page.locator('[data-post-preview-transition]').first();
    await expect(card).toBeVisible();

    const name = await card.evaluate(
      (element) => getComputedStyle(element).viewTransitionName,
    );
    expect(name).not.toBe('none');
  });

  test('lets an ad-hoc view transition run its pseudo-element animation', async ({
    page,
  }) => {
    await page.goto('/');

    expect(await countViewTransitionAnimations(page)).toBeGreaterThan(0);
  });
});
