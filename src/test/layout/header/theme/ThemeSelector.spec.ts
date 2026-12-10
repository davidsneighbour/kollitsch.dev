import { test, expect } from '@playwright/test';
import { getMotionStyles, isEffectivelyInstant } from '../../../support/motion.ts';

test.describe('Theme toggle sun/moon morph reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('all four transitioning parts collapse to an instant swap', async ({
    page,
  }) => {
    await page.goto('/');

    for (const selector of [
      '.theme-toggle',
      '.theme-toggle-icon',
      '.theme-toggle-rays',
      '.theme-toggle-cutout',
    ]) {
      const styles = await getMotionStyles(page.locator(selector).first());
      expect(isEffectivelyInstant(styles.transitionDuration)).toBe(true);
    }
  });
});

test.describe('Theme toggle sun/moon morph with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('keeps its multi-part coordinated transition durations', async ({
    page,
  }) => {
    await page.goto('/');

    for (const selector of [
      '.theme-toggle',
      '.theme-toggle-icon',
      '.theme-toggle-rays',
      '.theme-toggle-cutout',
    ]) {
      const styles = await getMotionStyles(page.locator(selector).first());
      expect(isEffectivelyInstant(styles.transitionDuration)).toBe(false);
    }
  });
});

const visibleToggle = (page: import('@playwright/test').Page) =>
  page.locator('theme-selector .theme-toggle-icon:visible').first();

test.describe('Theme switch curtain with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('drops the new theme from the toggle as a clip-path curtain', async ({
    page,
  }) => {
    await page.goto('/');
    const root = page.locator('html');
    const before = await root.getAttribute('data-theme');

    await visibleToggle(page).click();

    await expect(root).toHaveAttribute('data-theme-curtain', '');
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getAnimations()
            .some(
              (animation) =>
                animation.effect instanceof KeyframeEffect &&
                animation.effect.pseudoElement ===
                  '::view-transition-new(root)' &&
                animation.effect
                  .getKeyframes()
                  .some((frame) => String(frame['clipPath']).startsWith('polygon(')),
            ),
        ),
      )
      .toBe(true);

    await expect(root).not.toHaveAttribute('data-theme-curtain', /.*/, {
      timeout: 3000,
    });
    await expect(root).not.toHaveAttribute('data-theme', before ?? '');
  });
});

test.describe('Theme switch curtain with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('switches the theme at once without a curtain', async ({ page }) => {
    await page.goto('/');
    const root = page.locator('html');
    const before = await root.getAttribute('data-theme');

    await visibleToggle(page).click();

    await expect(root).not.toHaveAttribute('data-theme', before ?? '');
    expect(await root.getAttribute('data-theme-curtain')).toBeNull();
    const curtainRunning = await page.evaluate(() =>
      document
        .getAnimations()
        .some(
          (animation) =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.pseudoElement?.startsWith('::view-transition'),
        ),
    );
    expect(curtainRunning).toBe(false);
  });
});
