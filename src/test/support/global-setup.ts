import { chromium, type FullConfig } from '@playwright/test';

/**
 * Connects one browser to the dev server before the first test.
 *
 * Vite holds back a `full-reload` that happens while no browser is connected,
 * for example when Astro writes its content store at start-up, and sends it to
 * the first client. Without this step, that client is the first test, and the
 * page reloads while the test uses it.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const use = config.projects[0]?.use;
  if (!use?.baseURL) throw new Error('The Playwright project needs a baseURL.');

  const browser = await chromium.launch({ channel: use.channel ?? 'chrome' });
  try {
    const context = await browser.newContext({
      baseURL: use.baseURL,
      ignoreHTTPSErrors: use.ignoreHTTPSErrors ?? false,
    });
    // A built site has no Vite client and never reloads.
    const client = await context.request.get('/@vite/client');
    if (!client.ok()) return;

    const page = await context.newPage();
    const connected = page.waitForEvent('websocket', {
      predicate: async (socket) => {
        await socket.waitForEvent('framereceived', {
          predicate: ({ payload }) => String(payload).includes('"connected"'),
        });
        return true;
      },
    });
    await Promise.all([connected, page.goto('/')]);
  } finally {
    await browser.close();
  }
}
