// @vitest-environment node

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string): Promise<string> =>
  fs.readFile(path.join(srcDir, file), 'utf8');

describe('About page', () => {
  it('shows the portrait with a text alternative before the text', async () => {
    const src = await read('layouts/ContentPageAbout.astro');

    expect(src).toContain('alt="Caricature of Patrick Kollitsch');
    expect(src.indexOf('<Image')).toBeLessThan(src.indexOf('<slot />'));
  });

  it('limits the portrait, so that large text keeps readable lines', async () => {
    const src = await read('layouts/ContentPageAbout.astro');

    expect(src).toContain(' w-[min(7rem,30%)] ');
    expect(src).toContain('md:w-[min(12rem,30%)]');
  });

  it('is published and gives readers a next step', async () => {
    const page = await read('pages/about.md');

    expect(page).toContain('@layouts/ContentPageAbout.astro');
    expect(page).not.toMatch(/^draft: true$/m);
    expect(page.match(/\]\(\/connect\/\)/g)).toHaveLength(2);
    expect(page.trim().split('\n').at(-1)).toContain('](/connect/)');
    expect(page).toContain('](/blog/)');
  });

  it('gives the same first year online as the linked post', async () => {
    const page = await read('pages/about.md');
    const post = await read('content/blog/2021/another-new-beginning/index.md');

    expect(page).toContain('since 6 October 1994');
    expect(post).toContain('October day in 1994');
  });
});
