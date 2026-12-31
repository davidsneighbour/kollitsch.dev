import type { Page } from '@playwright/test';

/**
 * Runs an action that starts a client-side navigation, and waits until the
 * new page is ready. The URL changes before `astro:page-load`, which is when
 * the scripts bind their handlers, so a click right after the URL change can
 * be lost. Not for full page loads, which discard the listener.
 */
export async function navigateClientSide(
  page: Page,
  action: () => Promise<unknown>,
): Promise<void> {
  const flag = await page.evaluateHandle(() => {
    const state = { loaded: false };
    document.addEventListener(
      'astro:page-load',
      () => {
        state.loaded = true;
      },
      { once: true },
    );
    return state;
  });
  await action();
  await page.waitForFunction((state) => state.loaded, flag);
}
