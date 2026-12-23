// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import fs from 'fs/promises';
import { JSDOM } from 'jsdom';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import ShareSeparator from './ShareSeparator.astro';

describe('ShareSeparator component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'ShareSeparator.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });
});

it('renders the configured Mastodon fallback and lazy instance settings', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ShareSeparator, {
    props: { description: 'A description', title: 'A & B' },
    request: new Request('https://kollitsch.dev/example/'),
  });
  const { document } = new JSDOM(html).window;
  const mastodonLinks = document.querySelectorAll('a[data-share-intent]');
  expect(mastodonLinks).toHaveLength(1);
  const mastodon = mastodonLinks[0];
  expect(mastodon?.querySelector('.sr-only')?.textContent).toBe('Mastodon');
  expect(mastodon?.getAttribute('aria-label')).toBe('Mastodon');
  expect(
    new URL(mastodon?.getAttribute('href') ?? '').searchParams.get('text'),
  ).toBe('A & B https://kollitsch.dev/example/');
  expect(
    JSON.parse(mastodon?.getAttribute('data-share-instance') ?? '{}')
      .storageKey,
  ).toBe('mastodon_instance_url');
  const bluesky = document.querySelector('a[href*="bsky.app"]');
  expect(bluesky).not.toBeNull();
  expect(bluesky?.hasAttribute('data-share-intent')).toBe(false);
});
