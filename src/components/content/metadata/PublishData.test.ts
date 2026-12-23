// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import fs from 'fs/promises';
import { JSDOM } from 'jsdom';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import PublishData from './PublishData.astro';

describe('PublishData component (props contract)', () => {
  it('exports a Props interface/type', async () => {
    // resolve the .astro component path relative to this test file
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentPath = path.join(testDir, 'PublishData.astro');

    const src = await fs.readFile(componentPath, 'utf8');

    // heuristic: match `export interface XProps` or `export type XProps =`
    const regex = /export\s+(?:interface|type)\s+[A-Za-z0-9_]*Props\b/;
    expect(regex.test(src)).toBe(true);
  });
});

it('gives the development edit link an accessible name and the source URL', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(PublishData, {
    props: {
      post: {
        data: { date: new Date('2026-11-14T00:00:00Z') },
        id: '2026/example',
      },
    },
  });
  const links = new JSDOM(html).window.document.querySelectorAll(
    'a[href^="vscode://file/"]',
  );
  expect(links).toHaveLength(1);
  const link = links[0];
  expect(link?.getAttribute('aria-label')).toBe('Edit post in VS Code');
  expect(link?.getAttribute('href')).toMatch(
    /src\/content\/blog\/2026\/example\/index\.md$/,
  );
});

it('gives the search index the date in the format of the site', async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(PublishData, {
    props: {
      post: {
        data: { date: new Date('2026-11-14T00:00:00Z') },
        id: '2026/example',
      },
    },
  });
  expect(
    new JSDOM(html).window.document
      .querySelector('[data-pagefind-meta]')
      ?.getAttribute('data-pagefind-meta'),
  ).toBe('published:14 November 2026');
});
