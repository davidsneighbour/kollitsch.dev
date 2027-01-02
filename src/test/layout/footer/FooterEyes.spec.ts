import { expect, type Page, test } from '@playwright/test';

/** Pupil displacement from its eye centre, in the 400px image coordinates. */
async function gaze(page: Page): Promise<{ x: number; y: number }[]> {
  return page.locator('[data-footer-eyes]').evaluate((portrait) => {
    const box = portrait.getBoundingClientRect();
    const scale = box.width / 400;
    return [
      ...portrait.querySelectorAll<HTMLElement>('[data-footer-pupil]'),
    ].map((pupil) => {
      const rect = pupil.getBoundingClientRect();
      return {
        x:
          (rect.x + rect.width / 2 - box.x) / scale -
          Number(pupil.dataset['x']),
        y:
          (rect.y + rect.height / 2 - box.y) / scale -
          Number(pupil.dataset['y']),
      };
    });
  });
}

/** Largest angle, in degrees, between a pupil and the line to the pointer. */
async function gazeError(page: Page, x: number, y: number): Promise<number> {
  const pupils = await gaze(page);
  const targets = await page
    .locator('[data-footer-eyes]')
    .evaluate((portrait) => {
      const box = portrait.getBoundingClientRect();
      const scale = box.width / 400;
      return [
        ...portrait.querySelectorAll<HTMLElement>('[data-footer-pupil]'),
      ].map((pupil) => ({
        x: box.x + Number(pupil.dataset['x']) * scale,
        y: box.y + Number(pupil.dataset['y']) * scale,
      }));
    });
  return Math.max(
    ...pupils.map((pupil, index) => {
      const target = targets[index] ?? { x: 0, y: 0 };
      const angle =
        Math.atan2(pupil.y, pupil.x) - Math.atan2(y - target.y, x - target.x);
      return Math.abs(
        (Math.atan2(Math.sin(angle), Math.cos(angle)) * 180) / Math.PI,
      );
    }),
  );
}

test.describe('Footer portrait eyes', { tag: '@details' }, () => {
  test.use({
    contextOptions: { reducedMotion: 'no-preference' },
    viewport: { height: 900, width: 1440 },
  });

  test('look at a resting pointer when scrolled into view', async ({
    page,
  }) => {
    await page.goto('/tags/');
    await page.mouse.move(700, 850);
    await page
      .locator('[data-footer-eyes]')
      .evaluate((portrait) => portrait.scrollIntoView({ block: 'center' }));
    await expect(page.locator('[data-eyes-active]')).toBeVisible();
    await expect.poll(() => gazeError(page, 700, 850)).toBeLessThan(2);
  });

  test('look at the pointer in the left padding and at every edge', async ({
    page,
  }) => {
    await page.goto('/tags/');
    const portrait = page.locator('[data-footer-eyes]');
    await portrait.evaluate((element) =>
      element.scrollIntoView({ block: 'center' }),
    );
    for (const [x, y] of [
      [3, 450],
      [3, 890],
      [3, 5],
      [1430, 450],
      [700, 890],
    ] as const) {
      await page.mouse.move(x, y);
      await expect.poll(() => gazeError(page, x, y)).toBeLessThan(2);
    }
  });
});
