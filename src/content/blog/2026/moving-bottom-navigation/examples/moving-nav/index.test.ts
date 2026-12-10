// @vitest-environment node

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildPreviewDocument } from '@utils/code-playground.pure.ts';
import { createDescriptor } from '@utils/code-playground.schema.ts';
import { type Browser, chromium, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const directory = fileURLToPath(new URL('.', import.meta.url));
const files = Object.fromEntries(
  readdirSync(directory)
    .filter((name) => /\.(html|css|js|json)$/.test(name))
    .map((name) => [name, readFileSync(`${directory}${name}`, 'utf8')]),
);
const descriptor = createDescriptor({
  example: 'moving-nav',
  files,
  leaf: '2026/moving-bottom-navigation',
});
const defaults = JSON.parse(files['playground-state.json'] ?? '{}');
let browser: Browser;

async function preview(
  state = defaults,
  reducedMotion: 'reduce' | 'no-preference' = 'no-preference',
  duplicate = false,
): Promise<Page> {
  const page = await browser.newPage({ reducedMotion });
  const sources = Object.fromEntries(
    descriptor.files.map((file) => [file.path, file.code]),
  );
  sources['/playground-state.json'] = JSON.stringify(state);
  if (duplicate) {
    const html = sources['/index.html'] ?? '';
    const demo = html.match(/<div class="demo"[\s\S]*?\n {2}<\/div>/)?.[0];
    if (!demo) throw new Error('The preview root is missing.');
    sources['/index.html'] = html.replace('</body>', `${demo}</body>`);
  }
  await page.setContent(
    buildPreviewDocument({
      entry: descriptor.entry,
      files: sources,
      hooks: descriptor.hooks,
      instanceId: descriptor.instanceId,
      parentOrigin: null,
      revision: 0,
    }),
  );
  await page.waitForFunction(() =>
    document
      .querySelector('.navbar')
      ?.getAttribute('style')
      ?.includes('--active-index'),
  );
  return page;
}

describe('moving navigation example in a real browser', () => {
  beforeAll(async () => {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  });
  afterAll(async () => {
    await browser?.close();
  });

  it('activates every item with one pressed state and its panel colour', async () => {
    const page = await preview();
    try {
      for (const [index, name] of [
        'Home',
        'Explore',
        'Notifications',
        'Profile',
      ].entries()) {
        await page.getByRole('button', { exact: true, name }).click();
        expect(await page.locator('[aria-pressed="true"]').count()).toBe(1);
        expect(
          await page
            .getByRole('button', { exact: true, name })
            .getAttribute('aria-pressed'),
        ).toBe('true');
        expect(
          await page
            .locator('.navbar')
            .evaluate((el) =>
              (el as HTMLElement).style.getPropertyValue('--active-index'),
            ),
        ).toBe(String(index));
        expect(
          await page
            .locator('.demo')
            .evaluate((el) =>
              (el as HTMLElement).style.getPropertyValue('--panel-color'),
            ),
        ).toBe(
          [
            defaults.home,
            defaults.explore,
            defaults.notifications,
            defaults.profile,
          ][index],
        );
        expect(await page.getByRole('status').textContent()).toBe(
          `${name} selected`,
        );
      }
    } finally {
      await page.close();
    }
  });

  it('uses native Tab, Shift+Tab, Enter, and Space without moving focus', async () => {
    const page = await preview();
    try {
      await page.keyboard.press('Tab');
      expect(
        await page
          .getByRole('button', { exact: true, name: 'Home' })
          .evaluate((el) => el === document.activeElement),
      ).toBe(true);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      expect(
        await page
          .getByRole('button', { exact: true, name: 'Explore' })
          .getAttribute('aria-pressed'),
      ).toBe('true');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      const selected = page.getByRole('button', {
        exact: true,
        name: 'Notifications',
      });
      expect(await selected.getAttribute('aria-pressed')).toBe('true');
      expect(
        await selected.evaluate((el) => el === document.activeElement),
      ).toBe(true);
      expect(
        await selected
          .locator('.nav-icon-frame')
          .evaluate((el) => getComputedStyle(el).outlineWidth),
      ).toBe('3px');
      await page.keyboard.press('Shift+Tab');
      expect(
        await page
          .getByRole('button', { exact: true, name: 'Explore' })
          .evaluate((el) => el === document.activeElement),
      ).toBe(true);
    } finally {
      await page.close();
    }
  });

  it('keeps two roots independent in the same document', async () => {
    const page = await preview(defaults, 'no-preference', true);
    try {
      const roots = page.locator('[data-moving-nav]');
      expect(await roots.count()).toBe(2);
      await roots
        .nth(0)
        .getByRole('button', { exact: true, name: 'Profile' })
        .click();
      expect(
        await roots
          .nth(1)
          .getByRole('button', { exact: true, name: 'Home' })
          .getAttribute('aria-pressed'),
      ).toBe('true');
      await roots
        .nth(1)
        .getByRole('button', { exact: true, name: 'Explore' })
        .click();
      expect(
        await roots
          .nth(0)
          .getByRole('button', { exact: true, name: 'Profile' })
          .getAttribute('aria-pressed'),
      ).toBe('true');
    } finally {
      await page.close();
    }
  });

  it('applies geometry, duration, active item, and palette settings', async () => {
    const page = await preview({
      ...defaults,
      activeItem: 3,
      duration: 950,
      profile: '#112233',
      shapeRise: 56,
      shapeWidth: 180,
      surface: '#eeeeee',
    });
    try {
      expect(
        await page
          .locator('.navbar')
          .evaluate((el) => getComputedStyle(el, '::before').width),
      ).toBe('180px');
      expect(
        await page
          .locator('.navbar')
          .evaluate((el) => getComputedStyle(el, '::before').top),
      ).toBe('-56px');
      expect(
        await page
          .locator('.navbar')
          .evaluate(
            (el) => getComputedStyle(el, '::before').transitionDuration,
          ),
      ).toBe('0.95s');
      expect(
        await page
          .locator('.navbar')
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      ).toBe('rgb(238, 238, 238)');
      expect(
        await page
          .getByRole('button', { exact: true, name: 'Profile' })
          .getAttribute('aria-pressed'),
      ).toBe('true');
      expect(
        await page
          .locator('.demo')
          .evaluate((el) =>
            (el as HTMLElement).style.getPropertyValue('--panel-color'),
          ),
      ).toBe('#112233');
    } finally {
      await page.close();
    }
  });

  it('removes every transition under reduced motion and still activates', async () => {
    const page = await preview({ ...defaults, duration: 1200 }, 'reduce');
    try {
      const durations = await page.evaluate(() => [
        getComputedStyle(document.querySelector('.demo') as Element)
          .transitionDuration,
        getComputedStyle(
          document.querySelector('.navbar') as Element,
          '::before',
        ).transitionDuration,
        getComputedStyle(document.querySelector('.nav-icon-frame') as Element)
          .transitionDuration,
      ]);
      expect(durations).toEqual(['0s', '0s', '0s']);
      await page.getByRole('button', { exact: true, name: 'Profile' }).click();
      expect(await page.getByRole('status').textContent()).toBe(
        'Profile selected',
      );
    } finally {
      await page.close();
    }
  });
});
