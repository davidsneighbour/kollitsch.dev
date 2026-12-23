// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { load } from 'cheerio';
import fs from 'fs/promises';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import Search from './Search.astro';

const tags = [{ aliases: ['js'], count: 2, label: 'a"b<c', url: '/tags/x/' }];
let $: ReturnType<typeof load>;
let source = '';

beforeAll(async () => {
  const container = await AstroContainer.create();
  $ = load(
    await container.renderToString(Search, {
      props: { pageSize: 5, queryParam: 'query', tags },
      slots: { 'no-results': '<p id="ways-on">Ways on</p>' },
    }),
  );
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
    const root = $('[data-site-search]');
    expect(root.attr('data-page-size')).toBe('5');
    expect(root.attr('data-query-param')).toBe('query');
    expect(root.attr('data-bundle-path')).toBe('/pagefind/');
    expect(JSON.parse(root.attr('data-tags') ?? '')).toEqual(tags);
  });

  it('labels the field and announces the result count', () => {
    const input = $('form[role="search"] input[type="search"]');
    expect($(`label[for="${input.attr('id')}"]`).text()).not.toBe('');
    expect(input.attr('name')).toBe('query');
    // The visible text changes with each letter, the announced text does not.
    expect($('[data-search-status]').attr('role')).toBeUndefined();
    expect($('[data-search-announcer]').attr('role')).toBe('status');
    expect($('[data-search-results]').attr('role')).toBe('list');
  });

  it('hides the controls that need a query, and the ways on', () => {
    for (const name of ['clear', 'more', 'tags', 'help', 'shorter']) {
      expect($(`[data-search-${name}]`).attr('hidden')).toBeDefined();
    }
    expect($('[data-search-help] #ways-on')).toHaveLength(1);
    expect($('[data-search-clear]').attr('aria-label')).toBe('Clear search');
  });

  it('offers other ways to the posts without JavaScript', () => {
    const fallback = load($('noscript').html() ?? '');
    expect(fallback('a[href="/blog/"]')).toHaveLength(1);
    expect(fallback('a[href="/tags/"]')).toHaveLength(1);
  });

  it('keeps the query in the URL and the Astro history state', () => {
    expect(source).toContain('{ ...window.history.state, searchShown: shown }');
    expect(source).toContain('withQuery(window.location.href, param, query)');
  });

  it('checks the connection before it says that nothing matches', () => {
    expect(source).toContain(
      'if (found.length === 0 || isWeak) await checkConnection()',
    );
  });

  it('never inserts HTML from the index', () => {
    expect(source).not.toMatch(/innerHTML|insertAdjacentHTML|set:html/);
  });
});
