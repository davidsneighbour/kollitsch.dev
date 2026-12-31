import { test, expect, type Page } from '@playwright/test';
import { getMotionStyles } from '../support/motion.ts';

/**
 * Scrolls the site title's hero out of view so the mesh's own
 * IntersectionObserver trigger (`[data-mesh-trigger]`, right after
 * <SiteTitle>) fires and `.mesh` gets `is-visible`.
 */
async function revealMesh(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-mesh-trigger]').waitFor();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.mesh')).toHaveClass(/is-visible/);
}

test.describe('Mesh lazy loading', { tag: '@details' }, () => {
  test('loads the renderer module only after the trigger is crossed', async ({
    page,
  }) => {
    // Dev serves `mesh-renderer.ts`; a production build emits a
    // `mesh-renderer.<hash>.js` chunk. Both match.
    const rendererRequests: string[] = [];
    page.on('request', (request) => {
      if (/mesh-renderer/.test(request.url())) {
        rendererRequests.push(request.url());
      }
    });

    await page.goto('/');
    await page.locator('[data-mesh-trigger]').waitFor();
    await page.waitForLoadState('networkidle');
    expect(rendererRequests).toEqual([]);
    await expect(page.locator('.mesh')).not.toHaveClass(/is-visible/);

    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(page.locator('.mesh')).toHaveClass(/is-visible/);
    expect(rendererRequests).toHaveLength(1);
  });
});

test.describe('Mesh reduced motion', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'reduce' });

  test('fades in on a shortened transition', async ({ page }) => {
    await revealMesh(page);

    const styles = await getMotionStyles(page.locator('.mesh'));
    expect(styles.transitionDuration).toBe('0.4s');
  });

  test('draws a single static frame and does not react to the pointer', async ({
    page,
  }) => {
    await revealMesh(page);

    const canvas = page.locator('.mesh-canvas');
    const before = await canvas.evaluate((element) =>
      (element as HTMLCanvasElement).toDataURL(),
    );

    // Sweep the pointer across the mesh box - under no-preference this would
    // both push particles around (repulsion) and brighten dots/lines near it
    // (glow); under reduced motion neither effect is wired up, and the rAF
    // loop that would otherwise redraw every frame never started.
    await page.mouse.move(300, 650);
    await page.mouse.move(900, 600, { steps: 10 });
    await page.waitForTimeout(500);

    const after = await canvas.evaluate((element) =>
      (element as HTMLCanvasElement).toDataURL(),
    );
    expect(after).toBe(before);
  });
});

test.describe('Mesh with motion allowed', { tag: '@details' }, () => {
  test.use({ reducedMotion: 'no-preference' });

  test('fades in on the configured (longer) transition', async ({ page }) => {
    await revealMesh(page);

    const styles = await getMotionStyles(page.locator('.mesh'));
    expect(styles.transitionDuration).toBe('6s');
  });

  test('keeps its ambient drift animation loop running', async ({ page }) => {
    await revealMesh(page);

    const canvas = page.locator('.mesh-canvas');
    const before = await canvas.evaluate((element) =>
      (element as HTMLCanvasElement).toDataURL(),
    );
    await expect
      .poll(() =>
        canvas.evaluate(
          (element, first) =>
            (element as HTMLCanvasElement).toDataURL() !== first,
          before,
        ),
      )
      .toBe(true);
  });
});
