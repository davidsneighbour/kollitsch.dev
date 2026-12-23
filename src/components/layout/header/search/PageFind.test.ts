// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';
import PageFind from './PageFind.astro';

const render = async (props = {}) => {
  const container = await AstroContainer.create();
  return load(await container.renderToString(PageFind, { props }));
};

describe('PageFind component', () => {
  it('opens the page with all results on Enter, as a normal form', async () => {
    const $ = await render();
    expect($('form').attr('action')).toBe('/find/');
    expect($('form input').attr('name')).toBe('q');
    const other = await render({ resultsPage: '/search/' });
    expect(other('form').attr('action')).toBe('/search/');
  });

  // Site owner decision, 23 December 2026 (issue #2311), see DESIGN.md. The
  // browser test `src/test/layout/header/HeaderSearch.spec.ts` checks the same
  // on phones.
  it('always has the link to all results, at every width', async () => {
    const $ = await render();
    const link = $('[data-header-search-panel] > [data-header-search-all]');
    expect(link).toHaveLength(1);
    expect(link.attr('href')).toBe('/find/');
    expect(link.attr('hidden')).toBeUndefined();
    expect(link.attr('aria-hidden')).toBeUndefined();
    const classes = (link.attr('class') ?? '').split(/\s+/);
    // It keeps its height, and no breakpoint hides it.
    expect(classes).toContain('shrink-0');
    expect(classes).toContain('min-h-11');
    expect(
      classes.filter((name) =>
        /(?:^|:)(?:hidden|invisible|sr-only)$/.test(name),
      ),
    ).toEqual([]);
  });

  it('connects the field with the list for screen readers', async () => {
    const $ = await render();
    const input = $('form input');
    expect(input.attr('role')).toBe('combobox');
    expect(input.attr('aria-label')).toBe('Search posts and pages');
    expect($(`#${input.attr('aria-controls')}`).attr('role')).toBe('listbox');
    expect($('[data-header-search-announcer]').attr('role')).toBe('status');
  });
});
