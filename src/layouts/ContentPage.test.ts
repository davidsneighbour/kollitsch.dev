// @vitest-environment node

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const layoutDir = path.dirname(fileURLToPath(import.meta.url));
const readLayout = (name: string): Promise<string> =>
  fs.readFile(path.join(layoutDir, name), 'utf8');

describe('ContentPage layout', () => {
  it('scales the page title so that it is not smaller than the section headings', async () => {
    const src = await readLayout('ContentPage.astro');
    const title = src.match(/<Heading\s[^>]*level=\{1\}[^>]*>/)?.[0] ?? '';

    expect(title).toContain('text-4xl md:text-5xl xl:text-6xl');
  });

  it('keeps the animated mesh behind an opaque article area', async () => {
    const src = await readLayout('ContentPage.astro');
    const article = src.match(/<article[\s\S]*?class="([^"]*)"/);

    expect(article?.[0]).toContain('data-obscures-mesh');
    expect(article?.[1]?.split(' ')).toContain('bg-background');
  });

  it('does not enlarge the contact page headings before the page title', async () => {
    const src = await readLayout('ContentPageConnect.astro');

    expect(src).not.toContain('sm:text-5xl');
    expect(src).toContain('md:text-5xl');
  });
});
