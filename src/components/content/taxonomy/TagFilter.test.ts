// @vitest-environment node

import fs from 'fs/promises';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('TagFilter component (props & source checks)', () => {
  const componentPath = path.join(
    process.cwd(),
    'src/components/content/taxonomy/TagFilter.astro',
  );

  it('exports a Props interface/type', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    const regex = /export\s+(?:interface|type)\s+\w*Props\b/;
    expect(regex.test(src)).toBe(true);
  });

  it('contains a default filterId value', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    expect(
      src.includes('filterId = "default"') ||
        src.includes("filterId = 'default'") ||
        src.includes('filterId = "default"'),
    ).toBe(true);
  });

  it('supports concise placeholder text and an optional note', async () => {
    const src = await fs.readFile(componentPath, 'utf8');

    expect(src).toContain('placeholder?: string');
    expect(src).toContain("placeholder = 'Search tags...'");
    expect(src).toContain('note?: string');
    expect(src).toContain('{note ?');
  });

  it('does not contain inline styles', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    expect(src.includes(' style=')).toBe(false);
  });

  it('uses the shared, unit-tested matching rules', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    expect(src).toContain("from '@utils/tag-search.pure.ts'");
    expect(src).toMatch(
      /searchTagLabels\(\s*labels,\s*input\.value,\s*aliases/,
    );
  });

  it('keeps search-only tags hidden until filtering starts', async () => {
    const src = await fs.readFile(componentPath, 'utf8');

    expect(src).toContain('data-tag-filter-default-hidden');
    expect(src).toContain('isSearching ? !positions : tag.hiddenByDefault');
  });

  it('hides default-only content during a search', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    expect(src).toContain('data-tag-filter-default-only');
    expect(src).toContain('element.hidden = isSearching');
  });

  it('renders the default count on the server', async () => {
    const src = await fs.readFile(componentPath, 'utf8');
    expect(src).toContain('describeTagCount(counts.visible, counts.total)');
  });

  it('keeps the query in the URL when a parameter is set', async () => {
    const src = await fs.readFile(componentPath, 'utf8');

    expect(src).toContain('queryParam?: string');
    expect(src).toContain('window.history.replaceState');
  });

  it('has one live region and offers the site search during every search', async () => {
    const src = await fs.readFile(componentPath, 'utf8');

    expect(src.match(/aria-live=/g)).toHaveLength(1);
    expect(src).toContain('href="/find/"');
    expect(src).toContain('new URLSearchParams({ q: query })');
    expect(src).toContain('siteSearch.hidden = !isSearching');
  });
});
