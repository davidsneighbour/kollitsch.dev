import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const TABS = '/blog/2026/sliding-tab-navigation/';
const CHLADNI = '/blog/2027/interactive-chladni-figures/';
const PANTONE = '/blog/2026/pantone-is-not-a-hex-code/';

async function openPlayground(page: Page): Promise<Locator> {
  const section = page.locator('[data-playground-example]').first();
  await section.scrollIntoViewIfNeeded();
  await expect(section.getByRole('button', { name: 'Copy link' })).toBeEnabled();
  return section;
}

async function replaceFile(
  page: Page,
  section: Locator,
  name: string,
  code: string,
): Promise<void> {
  await section.getByRole('tab', { name }).click();
  await section.locator('.cm-content:visible').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('"Copy link" includes a setting that was changed just before', async ({
  page,
}) => {
  // Record the copied text, because clipboard access depends on the browser.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset['copied'] = text;
        },
      },
    });
  });
  await page.goto(CHLADNI);
  const section = await openPlayground(page);
  // One task for both steps, so the delayed address bar cannot catch up.
  await section.getByRole('slider', { name: 'Mode n' }).fill('7');
  await section
    .getByRole('button', { name: 'Copy link' })
    .evaluate((button: HTMLElement) => button.click());
  await expect(page.locator('html')).toHaveAttribute('data-copied', /#chladni\.n=7$/);
});

test('changed settings reach the running demo without a restart', async ({
  page,
}) => {
  await page.goto(TABS);
  const section = await openPlayground(page);
  const frame = section.frameLocator('iframe');
  const item = frame.getByRole('button', { exact: true, name: 'Notifications' });
  // The first preview after hydration has the bridge that receives settings.
  await expect
    .poll(() => section.locator('iframe').getAttribute('srcdoc'))
    .toContain('"revision":1');
  await expect(async () => {
    await item.click();
    await section.getByRole('slider', { exact: true, name: 'Tab width' }).fill('90');
    await expect(frame.locator('.navbar')).toHaveCSS('--tab-width', '90px');
    await expect(item).toHaveAttribute('aria-pressed', 'true');
  }).toPass();
  await section.getByLabel('Notifications panel hex value').fill('#112233');
  await expect(frame.locator('.demo')).toHaveCSS('--panel-color', '#112233');
  await expect(item).toHaveAttribute('aria-pressed', 'true');
  expect(await section.locator('iframe').getAttribute('srcdoc')).toContain(
    '"revision":1',
  );
});

test('a demo that ignores changed settings is rebuilt with them', async ({
  page,
}) => {
  await page.goto(PANTONE);
  const section = await openPlayground(page);
  await section.getByRole('button', { name: 'Edit code' }).click();
  await replaceFile(
    page,
    section,
    'index.js',
    "import state from './playground-state.json' with { type: 'json' };\ndocument.querySelector('#result').textContent = `brightness ${state.brightness}`;",
  );
  const result = section.frameLocator('iframe').locator('#result');
  await expect(result).toHaveText('brightness 100');
  for (const value of ['50', '60']) {
    await section
      .getByRole('slider', { name: 'Illustrative brightness' })
      .fill(value);
    await expect(result).toHaveText(`brightness ${value}`);
  }
});

test('edits survive closing the editor and a reload, and a reset asks first', async ({
  page,
}) => {
  await page.goto(PANTONE);
  let section = await openPlayground(page);
  const heading = () => section.frameLocator('iframe').locator('h1');
  await section.getByRole('button', { name: 'Edit code' }).click();
  await expect(section.getByRole('tab', { name: 'playground-state.json' })).toHaveCount(0);
  await replaceFile(page, section, 'index.html', '<h1>Edited</h1>');
  await expect(heading()).toHaveText('Edited');

  await section.getByRole('button', { name: 'Close editor' }).click();
  await expect(section.getByRole('button', { name: 'Edit code' })).toBeFocused();
  await expect(heading()).toHaveText('Edited');
  await expect(section.getByText('Changed: index.html')).toBeVisible();

  await page.reload();
  section = await openPlayground(page);
  await expect(heading()).toHaveText('Edited');

  await section.getByRole('button', { name: 'Reset all' }).click();
  await page.keyboard.press('Escape');
  await expect(section.getByRole('button', { name: 'Reset all' })).toBeFocused();

  await section.getByRole('button', { name: 'Edit code' }).click();
  await section.getByRole('tab', { name: 'index.html' }).click();
  await section.getByRole('button', { name: 'Reset index.html' }).click();
  await expect(heading()).toHaveText('Edited');
  await section.getByRole('button', { exact: true, name: 'Discard' }).click();
  await expect(heading()).toHaveText('Aqua Splash: screen approximation');

  await page.reload();
  section = await openPlayground(page);
  await expect(heading()).toHaveText('Aqua Splash: screen approximation');
  await expect(section.getByText('No changes')).toBeVisible();
});

test('a script error names the file and the line in every view', async ({
  page,
}) => {
  await page.goto(CHLADNI);
  const section = await openPlayground(page);
  await section.getByRole('button', { name: 'Edit code' }).click();
  await section.getByRole('button', { exact: true, name: 'Code' }).click();
  await replaceFile(page, section, 'index.js', "\n\nthrow new Error('Broken');");
  await expect(section.getByText('index.js, line 3: Uncaught Error: Broken', { exact: true })).toBeVisible();

  await section.getByRole('button', { name: 'Reset index.js' }).click();
  await section.getByRole('button', { exact: true, name: 'Discard' }).click();
  await replaceFile(page, section, 'field.js', "export function amplitude() {} export function validateState() {} export function pixelToCoordinate() {} export function coordinateToPixel() {}\nthrow new Error('Module');");
  await expect(section.getByText('field.js, line 2: Uncaught Error: Module', { exact: true })).toBeVisible();
});

test('the preview stays in view while the controls scroll on a phone', {
  tag: '@details',
}, async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  for (const [path, last] of [
    [CHLADNI, 'Signed wave view'],
    [TABS, 'Profile panel hex value'],
  ] as const) {
    await page.goto(path);
    const section = await openPlayground(page);
    const control = section
      .getByRole('switch', { name: last })
      .or(section.getByLabel(last));
    await control.evaluate((element) =>
      element.scrollIntoView({ behavior: 'instant', block: 'end' }),
    );
    await expect(section.locator('iframe')).toBeInViewport({ ratio: 0.95 });
    // A control that gets focus is not hidden behind the preview.
    await section.locator('fieldset input').first().focus();
    await expect
      .poll(async () => {
        const frame = await section.locator('iframe').boundingBox();
        const field = await section.locator('fieldset input').first().boundingBox();
        return (field?.y ?? 0) - (frame?.y ?? 0) - (frame?.height ?? 0);
      })
      .toBeGreaterThanOrEqual(0);
  }
});

test('undo works for a file after another file was open', async ({ page }) => {
  await page.goto(PANTONE);
  const section = await openPlayground(page);
  await section.getByRole('button', { name: 'Edit code' }).click();
  const code = section.locator('.cm-content:visible');
  await section.getByRole('tab', { name: 'styles.css' }).click();
  await replaceFile(page, section, 'styles.css', 'h1 { color: red; }');
  await replaceFile(page, section, 'index.html', '<h1>Edited</h1>');
  await section.getByRole('tab', { name: 'styles.css' }).click();
  await expect(code).toHaveText('h1 { color: red; }');
  await code.click();
  await page.keyboard.press('ControlOrMeta+z');
  // The status compares with the original, so `styles.css` is as it was.
  await expect(
    section.getByText('Changed: index.html', { exact: true }),
  ).toBeVisible();

  // The static source says that it does not contain the other edit.
  await section.getByRole('button', { name: 'Close editor' }).click();
  await expect(
    section.getByText('Original source files, without your edits'),
  ).toBeVisible();
});

test('number and colour fields explain invalid values and keep the last one', async ({
  page,
}) => {
  await page.goto(TABS);
  const section = await openPlayground(page);
  const duration = section.getByLabel('Motion duration in ms');
  await duration.fill('');
  await expect(duration).toHaveAccessibleDescription(
    /Enter a number from \d+ to \d+\./,
  );
  await duration.blur();
  await expect(duration).toHaveValue('560');

  const hex = section.getByLabel('Home panel hex value');
  await hex.fill('#12');
  await expect(hex).toHaveAccessibleDescription(/Use a hex colour/);
  await hex.fill('#abc');
  await hex.blur();
  await expect(hex).toHaveValue('#aabbcc');
  await hex.fill('85CED1');
  await expect(hex).toHaveValue('#85ced1');
  await hex.fill('nope');
  await hex.blur();
  await expect(hex).toHaveValue('#85ced1');
});

test('Back returns to the settings from before a settings link', async ({
  page,
}) => {
  await page.goto(CHLADNI);
  const section = await openPlayground(page);
  const n = section.getByRole('slider', { name: 'Mode n' });
  const m = section.getByRole('slider', { name: 'Mode m' });
  await n.fill('2');
  await expect(page).toHaveURL(/#chladni\.n=2$/);
  await page.getByRole('link', { exact: true, name: '3 and 5' }).click();
  await expect(n).toHaveValue('3');
  await expect(m).toHaveValue('5');
  await page.goBack();
  await expect(n).toHaveValue('2');
  await expect(m).toHaveValue('4');
  await page.goForward();
  await expect(n).toHaveValue('3');
  await expect(m).toHaveValue('5');

  // A link to a heading is not a settings link and keeps the settings.
  await section.locator('a.heading-link').click();
  await expect(page).toHaveURL(/#playground-/);
  await page.waitForTimeout(1000);
  await expect(n).toHaveValue('3');
});

test('the error status leads to the message', async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(CHLADNI);
  const section = await openPlayground(page);
  await section.getByRole('button', { name: 'Edit code' }).click();
  await replaceFile(page, section, 'index.js', "throw new Error('Broken');");
  await section
    .getByRole('button', { name: 'Preview error: show message' })
    .click();
  await expect(
    section.getByText('index.js, line 1: Uncaught Error: Broken', {
      exact: true,
    }),
  ).toBeInViewport();
});

test('a field reached backwards is not behind the sticky preview', {
  tag: '@details',
}, async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto(PANTONE);
  const section = await openPlayground(page);
  await expect
    .poll(() =>
      section
        .locator('[data-playground-stage] > div')
        .first()
        .evaluate((element) => getComputedStyle(element).position),
    )
    .toBe('sticky');
  const summary = section.locator('summary');
  await summary.evaluate((element) =>
    element.scrollIntoView({ behavior: 'instant', block: 'center' }),
  );
  await summary.focus();
  for (let index = 0; index < 4; index += 1) {
    await page.keyboard.press('Shift+Tab');
    await expect
      .poll(async () => {
        const frame = await section.locator('iframe').boundingBox();
        const field = await section.locator('input:focus').boundingBox();
        return (field?.y ?? 0) - (frame?.y ?? 0) - (frame?.height ?? 0);
      })
      .toBeGreaterThanOrEqual(0);
  }
});
