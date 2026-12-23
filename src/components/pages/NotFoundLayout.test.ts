// @vitest-environment node

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  new URL('./NotFoundLayout.astro', import.meta.url),
  'utf8',
);

describe('NotFoundLayout component', () => {
  it('links to the posts and the search, not only to the home page', () => {
    for (const href of ['/', '/blog/', '/find/', '/connect/']) {
      expect(src).toContain(`href="${href}"`);
    }
  });

  it('shows whose site it is and applies the stored theme', () => {
    expect(src).toContain('<BrandLogo');
    expect(src).toContain("localStorage.getItem('kdev-theme')");
    expect(src).toContain('document.documentElement.dataset.theme');
  });

  it('shows "Go back" only when there is a page to go back to', () => {
    expect(src).toMatch(/as="button"[^>]*data-go-back\s+hidden/);
    expect(src).toContain('history.length < 2');
    expect(src).not.toContain('href="#"');
  });
});
