// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import fs from 'fs/promises';
import { JSDOM } from 'jsdom';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import Search from './Search.astro';

const tags = [{ aliases: ['js'], count: 2, label: 'a"b<c', url: '/tags/x/' }];
let document: Document;
let source = '';

beforeAll(async () => {
  const container = await AstroContainer.create();
  document = new JSDOM(
    await container.renderToString(Search, {
      props: { pageSize: 5, queryParam: 'query', tags },
      slots: { start: '<p id="ways-on">Ways on</p>' },
    }),
  ).window.document;
  source = await fs.readFile(
    path.join(process.cwd(), 'src/components/features/search/Search.astro'),
    'utf8',
  );
});

describe('Search component', () => {
  it('exports a Props interface/type', () => {
    expect(source).toMatch(/export\s+(?:interface|type)\s+\w*Props\b/);
  });

  it('passes its configuration to the browser', () => {
    const root = document.querySelector('[data-site-search]');
    expect(root?.getAttribute('data-page-size')).toBe('5');
    expect(root?.getAttribute('data-query-param')).toBe('query');
    expect(root?.getAttribute('data-base')).toBe('');
    expect(JSON.parse(root?.getAttribute('data-tags') ?? '')).toEqual(tags);
  });

  it('labels the field and announces the result count', () => {
    const input = document.querySelector(
      'form[role="search"] input[type="search"]',
    );
    const label = document.querySelector(`label[for="${input?.id}"]`);
    expect(label).not.toBeNull();
    expect(label?.textContent).not.toBe('');
    expect(input?.getAttribute('name')).toBe('query');
    // The visible text changes with each letter, the announced text does not.
    const status = document.querySelector('[data-search-status]');
    expect(status).not.toBeNull();
    expect(status?.hasAttribute('role')).toBe(false);
    expect(
      document.querySelector('[data-search-announcer]')?.getAttribute('role'),
    ).toBe('status');
    expect(
      document.querySelector('[data-search-results]')?.getAttribute('role'),
    ).toBe('list');
  });

  it('hides the controls that need a query, and the ways on', () => {
    for (const name of ['clear', 'more', 'tags', 'help']) {
      expect(
        document.querySelector(`[data-search-${name}]`)?.hasAttribute('hidden'),
      ).toBe(true);
    }
    expect(
      document.querySelectorAll('[data-search-help] #ways-on'),
    ).toHaveLength(1);
    expect(
      document.querySelector('[data-search-clear]')?.getAttribute('aria-label'),
    ).toBe('Clear search');
  });

  it('offers other ways to the posts without JavaScript', () => {
    const fallback = new JSDOM(document.querySelector('noscript')?.innerHTML)
      .window.document;
    expect(fallback.querySelectorAll('a[href="/blog/"]')).toHaveLength(1);
    expect(fallback.querySelectorAll('a[href="/tags/"]')).toHaveLength(1);
  });

  it('keeps the query in the URL and the Astro history state', () => {
    expect(source).toContain('{ ...window.history.state, searchShown: shown }');
    expect(source).toContain('withQuery(window.location.href, param, query)');
  });

  it('never inserts HTML from the index', async () => {
    const engine = await fs.readFile(
      path.join(process.cwd(), 'src/utils/site-search-engine.ts'),
      'utf8',
    );
    expect(source + engine).not.toMatch(
      /innerHTML|insertAdjacentHTML|set:html/,
    );
  });
});
